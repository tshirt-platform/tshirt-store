"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { EMPTY_DESIGN_MESSAGE } from "@/lib/design/collect"
import { saveCurrentDraft, type SaveOutcome } from "@/lib/design/save-draft"
import { friendlyError } from "@/lib/errors"
import type { Snapshot } from "@/lib/store/design-history"
import { useDesignStore } from "@/lib/store/design.store"

function tell({ kind }: SaveOutcome): void {
  if (kind === "saved") toast.success("Đã lưu thiết kế. Bạn có thể quay lại chỉnh sửa sau.")
  if (kind === "empty") toast.error(EMPTY_DESIGN_MESSAGE)
  if (kind === "overtaken") toast.error("Bản vừa lưu không được giữ lại, vì có một bản khác đã lưu sau đó.", { duration: 10_000 })
  if (kind === "unremembered")
    toast.error("Trình duyệt này không cho lưu lại. Rời trang là mất thiết kế, trừ khi bạn cho nó vào giỏ hàng.", { duration: 12_000 })
}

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

  const here = useRef(false)
  useEffect(() => {
    here.current = true
    return () => {
      here.current = false
      // Left with the question open: the design saved before stays
      answered.current(false)
    }
  }, [])

  const save = useCallback(async () => {
    setSaving(true)
    try {
      const outcome = await saveCurrentDraft((savedAt) => {
        if (!here.current) return null
        return new Promise((resolve) => {
          answered.current = resolve
          setAsking(savedAt)
        })
      })
      if (outcome.kind === "saved") setSavedStep(outcome.step)
      tell(outcome)
    } catch (e) {
      toast.error(friendlyError(e, "Không thể lưu thiết kế"))
    } finally {
      setSaving(false)
    }
  }, [])

  return { saving, unsaved, save, asking, answer }
}
