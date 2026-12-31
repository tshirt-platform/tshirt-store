"use client"

import { useCallback, useRef, useState } from "react"
import { toast } from "sonner"
import type { DesignSide } from "@tshirt-platform/shared"
import { collectSides, EMPTY_DESIGN_MESSAGE, warnAboutProblems } from "@/lib/design/collect"
import { readDraft, saveDraft } from "@/lib/design/draft"
import { newDesignId, uploadDesignFile, uploadDesignScene } from "@/lib/design/upload"
import { friendlyError } from "@/lib/errors"
import type { Snapshot } from "@/lib/store/design-history"
import { useDesignStore } from "@/lib/store/design.store"

/** Saves the design and nothing else: no preview, no cart. It can be opened again on this device. */
export function useSaveDraft() {
  const [saving, setSaving] = useState(false)
  const [savedStep, setSavedStep] = useState<Snapshot | null>(null)
  // The first step is the design as it was opened
  const unsaved = useDesignStore((s) => s.history.length > 1 && s.history[s.historyIndex] !== savedStep)

  // When the draft that is in the way was saved, while the customer is asked about it
  const [asking, setAsking] = useState<number | null>(null)
  const answered = useRef<(replace: boolean) => void>(() => undefined)
  const answer = useCallback((replace: boolean) => {
    setAsking(null)
    answered.current(replace)
  }, [])

  /** False when the customer would rather keep the design saved earlier */
  const mayReplace = useCallback(async (productId: string): Promise<boolean> => {
    const kept = readDraft(productId)
    if (!kept || kept.designId === useDesignStore.getState().draftId) return true
    return new Promise((resolve) => {
      answered.current = resolve
      setAsking(kept.savedAt)
    })
  }, [])

  const save = useCallback(async () => {
    const productId = useDesignStore.getState().garment?.productId
    if (!productId || !(await mayReplace(productId))) return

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
      if (remembered) useDesignStore.setState({ draftId: designId })
      toast.success(
        remembered ? "Đã lưu thiết kế. Bạn có thể quay lại chỉnh sửa sau." : "Đã lưu thiết kế lên máy chủ (trình duyệt không cho nhớ lại)."
      )
    } catch (e) {
      toast.error(friendlyError(e, "Không thể lưu thiết kế"))
    } finally {
      setSaving(false)
    }
  }, [mayReplace])

  return { saving, unsaved, save, asking, answer }
}
