"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { startFromLink } from "@/hooks/useAddToDesign"
import { tellDropped } from "@/hooks/useLoadSavedDesign"
import { clearDraft, readDraft } from "@/lib/design/draft"
import type { SavedSides } from "@/lib/design/saved-sides"
import { fetchDesignScene, SceneUnavailable } from "@/lib/design/upload"
import { isColorAvailable } from "@/lib/print/garment"
import { useDesignStore } from "@/lib/store/design.store"

/** `drawing`: the draft is coming onto the canvas, too late to turn it away */
export type DraftPhase = "idle" | "fetching" | "drawing" | "failed"

/**
 * Opens the design last saved for this product, unless a link or the cart brought one along. Nothing can be
 * drawn until it is there or the customer turns it away with `skip`: it would replace that work.
 */
export function useRestoreDraft() {
  const canvas = useDesignStore((s) => s.canvas)
  const productId = useDesignStore((s) => s.garment?.productId ?? null)
  const editing = useDesignStore((s) => s.garment?.editLineItemId ?? null)
  const [phase, setPhase] = useState<DraftPhase>("idle")
  const [attempt, setAttempt] = useState(0)
  const stop = useRef<() => void>(() => undefined)

  useEffect(() => {
    if (!canvas || !productId || editing || startFromLink()) return
    const draft = readDraft(productId)
    if (!draft) return
    let left = false
    stop.current = () => {
      left = true
      setPhase("idle")
    }

    void (async () => {
      setPhase("fetching")
      try {
        const entries = await Promise.all(
          draft.sides.map(async (s) => [s.side, await fetchDesignScene(s.jsonUrl)] as const)
        )
        if (left) return
        setPhase("drawing")
        const { garment, setColor } = useDesignStore.getState()
        const color = garment?.config.colors.find((c) => c.name === draft.color)
        if (garment && color && isColorAvailable(garment, color)) setColor(color)
        const dropped = await useDesignStore.getState().loadSides(Object.fromEntries(entries) as SavedSides)
        if (left) return
        // Bought without the side that was left out, the draft is not used up
        if (dropped.length === 0) useDesignStore.setState({ draftId: draft.designId })
        setPhase("idle")
        tellDropped(dropped)
        // The draft keeps that side, should it come back. A second message would cover the first
        if (dropped.length > 0) return
        toast("Đã mở lại thiết kế bạn đã lưu", {
          action: {
            label: "Làm mới",
            onClick: () => {
              clearDraft(productId)
              window.location.reload()
            },
          },
        })
      } catch (e) {
        if (left) return
        // Only a design the server no longer has is forgotten. Anything else may work the next time
        const gone = e instanceof SceneUnavailable && e.status === 404
        if (gone) clearDraft(productId)
        setPhase(gone ? "idle" : "failed")
      }
    })()
    return () => stop.current()
  }, [canvas, productId, editing, attempt])

  return {
    phase,
    retry: useCallback(() => setAttempt((n) => n + 1), []),
    skip: useCallback(() => stop.current(), []),
  }
}
