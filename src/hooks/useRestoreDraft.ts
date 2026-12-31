"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { findGarmentColor } from "@tshirt-platform/shared"
import { startFromLink } from "@/hooks/useAddToDesign"
import { tellDropped } from "@/hooks/useLoadSavedDesign"
import { SceneBroken } from "@/lib/canvas/scene-broken"
import { clearDraft, readDraft } from "@/lib/design/draft"
import { fetchSavedDesign } from "@/lib/design/open-saved"
import { SceneUnavailable } from "@/lib/design/upload"
import { useDesignStore } from "@/lib/store/design.store"

/** `failed`: it may open another time. `broken`: its file cannot be read */
export type DraftPhase = "idle" | "opening" | "failed" | "broken"

/**
 * Opens the design last saved for this product, unless a link or the cart brought one along. Nothing can be
 * drawn until it is there or the customer turns it away with `skip`: it would replace that work.
 */
export function useRestoreDraft() {
  const canvas = useDesignStore((s) => s.canvas)
  const productId = useDesignStore((s) => s.garment?.productId ?? null)
  const editing = useDesignStore((s) => s.garment?.editLineItemId ?? null)
  const [phase, setPhase] = useState<DraftPhase>("idle")
  /** The draft the cover is about */
  const tried = useRef<string | null>(null)
  const opening = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!canvas || !productId || editing || startFromLink()) return
    const draft = readDraft(productId)
    if (!draft) return
    tried.current = draft.designId
    // Called off by the customer, or because the page was left: only the first still has a cover to lift
    let left = false
    const work = new AbortController()
    const { signal } = work
    opening.current = work

    void (async () => {
      setPhase("opening")
      try {
        const sides = await fetchSavedDesign(draft.sides, signal)
        const { garment, loadSides } = useDesignStore.getState()
        // Sold out or not: it is the customer's work, and they are told when they come to order it
        const color = findGarmentColor(draft.color, garment?.config.colors ?? []) ?? undefined
        const lostColor =
          draft.color && !color ? `Màu ${draft.color} không còn nữa, nên thiết kế mở trên màu ${garment?.color.name}. Bản đã lưu vẫn còn nguyên.` : null
        const dropped = await loadSides(sides, { color, signal })
        if (left) return
        // Without its side or its colour this is no longer that draft: neither buying nor saving it may use that up
        const whole = dropped.length === 0 && lostColor === null
        if (whole) useDesignStore.setState({ draftId: draft.designId })
        setPhase("idle")
        tellDropped(dropped, lostColor)
        if (!whole) return
        toast("Đã mở lại thiết kế bạn đã lưu", {
          action: { label: "Vẽ mới", onClick: () => void useDesignStore.getState().startAfresh() },
        })
      } catch (e) {
        if (left) return
        // The canvas is as it was before the draft, so what comes next starts clean
        if (signal.aborted) return setPhase("idle")
        // Only a design the server no longer has is forgotten. Anything else may work the next time
        const gone = e instanceof SceneUnavailable && e.status === 404
        if (gone) clearDraft(productId, draft.designId)
        setPhase(gone ? "idle" : e instanceof SceneBroken ? "broken" : "failed")
      }
    })()
    return () => {
      left = true
      work.abort()
      setPhase("idle")
    }
  }, [canvas, productId, editing])

  return {
    phase,
    /** Starts without the draft. It stays saved */
    skip: useCallback(() => {
      if (phase === "opening") opening.current?.abort()
      else setPhase("idle")
    }, [phase]),
    /** Starts without the draft and does not offer it again */
    forget: useCallback(() => {
      if (productId && tried.current) clearDraft(productId, tried.current)
      setPhase("idle")
    }, [productId]),
  }
}
