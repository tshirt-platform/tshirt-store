"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import type { DesignSide } from "@tshirt-platform/shared"
import { collectSides, EMPTY_DESIGN_MESSAGE, warnAboutProblems } from "@/lib/design/collect"
import { clearDraft, readDraft, saveDraft } from "@/lib/design/draft"
import type { SavedSides } from "@/lib/design/saved-sides"
import { fetchDesignScene, mayComeBack, newDesignId, uploadDesignFile, uploadDesignScene } from "@/lib/design/upload"
import { tellDropped } from "@/hooks/useLoadSavedDesign"
import { startFromLink } from "@/hooks/useAddToDesign"
import { friendlyError } from "@/lib/errors"
import { isColorAvailable } from "@/lib/print/garment"
import type { Snapshot } from "@/lib/store/design-history"
import { useDesignStore } from "@/lib/store/design.store"

/** Saves the design and nothing else: no preview, no cart. It can be opened again on this device. */
export function useSaveDraft() {
  const [saving, setSaving] = useState(false)
  const [savedStep, setSavedStep] = useState<Snapshot | null>(null)
  // The first step is the design as it was opened
  const unsaved = useDesignStore((s) => s.history.length > 1 && s.history[s.historyIndex] !== savedStep)

  const save = useCallback(async () => {
    const productId = useDesignStore.getState().garment?.productId
    if (!productId) return

    const { history, historyIndex } = useDesignStore.getState()
    setSaving(true)
    try {
      const sides = await collectSides()
      if (!sides) return
      if (sides.length === 0) {
        toast.error(EMPTY_DESIGN_MESSAGE)
        return
      }
      warnAboutProblems(sides)

      const designId = newDesignId()
      const stored = await Promise.all(
        sides.map(async (side) => {
          const ref = { designId, side: side.side as DesignSide }
          const [, jsonUrl] = await Promise.all([
            uploadDesignFile(side.png, { ...ref, kind: "png" }),
            uploadDesignScene(side.json, ref),
          ])
          return { side: side.side, jsonUrl }
        })
      )
      const remembered = saveDraft(productId, {
        designId,
        sides: stored,
        savedAt: Date.now(),
        color: useDesignStore.getState().garment?.color.name,
      })
      setSavedStep(history[historyIndex] ?? null)
      toast.success(
        remembered ? "Đã lưu thiết kế. Bạn có thể quay lại chỉnh sửa sau." : "Đã lưu thiết kế lên máy chủ (trình duyệt không cho nhớ lại)."
      )
    } catch (e) {
      toast.error(friendlyError(e, "Không thể lưu thiết kế"))
    } finally {
      setSaving(false)
    }
  }, [])

  return { saving, unsaved, save }
}

/** Opens the design last saved for this product, unless a link or the cart brought one along */
export function useRestoreDraft(): void {
  const canvas = useDesignStore((s) => s.canvas)
  const productId = useDesignStore((s) => s.garment?.productId ?? null)
  const editing = useDesignStore((s) => s.garment?.editLineItemId ?? null)
  const done = useRef<string | null>(null)

  useEffect(() => {
    if (!canvas || !productId || editing || done.current === productId) return
    done.current = productId
    if (startFromLink()) return
    const draft = readDraft(productId)
    if (!draft) return

    void (async () => {
      try {
        const entries = await Promise.all(
          draft.sides.map(async (s) => [s.side, await fetchDesignScene(s.jsonUrl)] as const)
        )
        const { canvas: open, garment, objects, history, setColor } = useDesignStore.getState()
        // The customer has gone on to something else meanwhile
        if (open !== canvas || garment?.productId !== productId || garment.editLineItemId) return
        // Work already begun is not replaced, least of all under an open preview. The first step is the empty shirt
        if (objects.length > 0 || history.length > 1) {
          toast("Bạn có một thiết kế đã lưu cho sản phẩm này", {
            description: "Mở bản đã lưu thì phần đang làm sẽ mất.",
            action: { label: "Mở bản đã lưu", onClick: () => window.location.reload() },
          })
          return
        }
        const color = garment.config.colors.find((c) => c.name === draft.color)
        if (color && isColorAvailable(garment, color)) setColor(color)
        const dropped = await useDesignStore.getState().loadSides(Object.fromEntries(entries) as SavedSides)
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
        // A draft that can no longer be read is dropped, so it does not fail on every visit
        if (!mayComeBack(e)) clearDraft(productId)
        else if (useDesignStore.getState().canvas === canvas) toast.error("Chưa mở được thiết kế đã lưu. Hãy tải lại trang để thử lại.")
      }
    })()
  }, [canvas, productId, editing])
}
