"use client"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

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
  return (
    <Dialog open={savedAt !== null} onOpenChange={(open) => !open && onAnswer(false)}>
      <DialogContent showCloseButton={false} className="inked gap-0 rounded-none bg-white p-6 text-base text-ink ring-0 sm:max-w-md">
        <DialogTitle className="display text-4xl">Bỏ bản đã lưu trước?</DialogTitle>
        <DialogDescription className="mt-3 text-base text-ink">
          Mỗi {noun} chỉ nhớ được một thiết kế, và bạn đang có một bản khác{savedAt ? ` lưu lúc ${when(savedAt)}` : ""}. Muốn giữ cả hai thì đừng lưu ở
          đây, hãy cho bản đang vẽ vào giỏ hàng.
        </DialogDescription>
        <div className="mt-6 grid gap-2.5">
          <button type="button" onClick={() => onAnswer(false)} className="h-13 bg-ink px-5 font-semibold text-white">Giữ bản cũ</button>
          <button type="button" onClick={() => onAnswer(true)} className="inked h-13 bg-white px-5 font-semibold hover:bg-sun">Lưu bản này, bỏ bản cũ</button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
