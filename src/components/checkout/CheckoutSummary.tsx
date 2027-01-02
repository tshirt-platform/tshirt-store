"use client"

import { useState } from "react"
import Image from "next/image"
import { ChevronDown, Loader2 } from "lucide-react"
import { CodeField } from "@/components/discounts/CodeField"
import { DiscountRows } from "@/components/discounts/DiscountRows"
import { Button } from "@/components/ui/button"
import { formatVND } from "@/lib/format"
import { pieceWord, previewOf, readDesign, sideLabel, lineSubtotal, type CartLine } from "@/lib/cart/line-item"
import { memberOf, wearerText } from "@/lib/cart/groups"
import type { CartTotals } from "@/lib/cart/totals"
import { sizeText } from "@/lib/print/garment-words"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

interface Props {
  items: CartLine[]
  totals: CartTotals
  /** The amounts are being worked out again */
  pending: boolean
  /** From the form, for codes that are counted per customer */
  email: string | null
  formId: string
  /** What is transferred first and what is paid on delivery; null until a way to pay is chosen */
  split: { now: number; later: number } | null
  submitting: boolean
  canSubmit: boolean
}

function Thumb({ line }: { line: CartLine }) {
  const design = readDesign(line)
  const src = design ? previewOf(design.designs[0]) : (line.thumbnail ?? null)
  return (
    <div className="bg-muted relative size-14 shrink-0 overflow-hidden border border-line">
      {src && <Image src={src} alt="" fill unoptimized sizes="56px" className="object-contain" />}
    </div>
  )
}

export function CheckoutSummary({ items, totals, pending, email, formId, split, submitting, canSubmit }: Props) {
  // On a phone the list is folded away so the form comes first; from lg up it is always shown
  const [open, setOpen] = useState(false)
  const { subtotal, discounts, shipping, other, total } = totals
  const count = items.reduce((n, l) => n + l.quantity, 0)

  return (
    <aside className="h-fit inked bg-white p-5 lg:sticky lg:top-24">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between font-semibold lg:pointer-events-none"
      >
        <span>{t("checkout.summary", { count })}</span>
        <span className="flex items-center gap-2 lg:hidden">
          <span className="text-sm font-normal">{formatVND(total)}</span>
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
        </span>
      </button>

      <ul className={cn("mt-4 space-y-3", open ? "block" : "hidden lg:block")}>
        {items.map((line) => {
          const design = readDesign(line)
          const member = memberOf(line)
          const detail = [member && wearerText(member), member && design?.garment && sizeText(design.garment.size)].filter(Boolean).join(" · ")
          const sides = design ? design.designs.map((d) => sideLabel(d.side)).join(" + ") : null
          return (
            <li key={line.id} className="flex gap-3 text-sm">
              <Thumb line={line} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{line.title}</p>
                {detail && <p className="truncate text-sm">{detail}</p>}
                <p className="text-muted-foreground text-sm">
                  {sides ? t("checkout.line.printed", { sides, count: line.quantity }) : t("checkout.line.plain", { count: line.quantity })}
                </p>
              </div>
              <p className="shrink-0">{formatVND(lineSubtotal(line))}</p>
            </li>
          )
        })}
      </ul>

      <dl className={cn("mt-4 space-y-2 border-t border-line pt-4 text-sm transition-opacity", pending && "opacity-50")} aria-busy={pending}>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">{t("money.subtotal")}</dt>
          <dd>{formatVND(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">{t("money.delivery")}</dt>
          <dd>{shipping === null ? "—" : formatVND(shipping)}</dd>
        </div>
        <DiscountRows discounts={discounts} other={other} piece={pieceWord(items)} />
        <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
          <dt>{t("money.total")}</dt>
          <dd>{formatVND(total)}</dd>
        </div>
        {split && split.now > 0 && (
          <>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("checkout.now")}</dt>
              <dd className="font-semibold">{formatVND(split.now)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("checkout.later")}</dt>
              <dd className="font-semibold">{formatVND(split.later)}</dd>
            </div>
          </>
        )}
      </dl>

      <CodeField disabled={submitting} email={email} />

      <Button type="submit" form={formId} size="lg" className="mt-5 w-full" disabled={!canSubmit || submitting}>
        {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : t("checkout.order")}
      </Button>
      {split && (
        <p className="text-muted-foreground mt-2 text-center text-sm">
          {total === 0 ? t("checkout.hint.free") : split.now > 0 ? t("checkout.hint.transfer") : t("checkout.hint.cash")}
        </p>
      )}
    </aside>
  )
}
