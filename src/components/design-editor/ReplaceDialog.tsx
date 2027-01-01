"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { t } from "@/lib/texts"

interface Props {
  /** When the design that would be lost was saved; null while nothing is being asked */
  savedAt: number | null
  noun: string
  onAnswer: (replace: boolean) => void
}

const when = (savedAt: number) =>
  new Date(savedAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "numeric" })

/** One design is remembered per product. Saving another over it is for the customer to decide */
export function ReplaceDialog({ savedAt, noun, onAnswer }: Props) {
  // It fades out after the answer, and should not lose its words meanwhile
  const [last, setLast] = useState(savedAt)
  if (savedAt !== null && savedAt !== last) setLast(savedAt)
  return (
    <Dialog open={savedAt !== null} onOpenChange={(open) => !open && onAnswer(false)}>
      <DialogContent showCloseButton={false} className="inked gap-0 rounded-none bg-white p-6 text-base text-ink ring-0 sm:max-w-md">
        <DialogTitle className="display text-4xl">{t("replace.title")}</DialogTitle>
        <DialogDescription className="mt-3 text-base text-ink">
          {t("replace.text", { noun, time: when(last ?? 0) })}
        </DialogDescription>
        <div className="mt-6 grid gap-2.5">
          <button type="button" onClick={() => onAnswer(false)} className="min-h-13 bg-ink px-5 font-semibold text-white">{t("replace.keep")}</button>
          <button type="button" onClick={() => onAnswer(true)} className="inked min-h-13 bg-white px-5 font-semibold hover:bg-sun">{t("replace.go")}</button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
