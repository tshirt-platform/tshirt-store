"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { saveCurrentDraft, type SaveOutcome } from "@/lib/design/save-draft"
import { friendlyError } from "@/lib/errors"
import type { Snapshot } from "@/lib/store/design-history"
import { useDesignStore } from "@/lib/store/design.store"
import { t } from "@/lib/texts"

function tell({ kind }: SaveOutcome): void {
  if (kind === "saved") toast.success(t("save.done"))
  if (kind === "empty") toast.error(t("save.empty"))
  if (kind === "overtaken") toast.error(t("save.overtaken"), { duration: 10_000 })
  if (kind === "unremembered")
    toast.error(t("save.unremembered"), { duration: 12_000 })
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
      toast.error(friendlyError(e, t("save.failed")))
    } finally {
      setSaving(false)
    }
  }, [])

  return { saving, unsaved, save, asking, answer }
}
