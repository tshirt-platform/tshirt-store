import { formatVND } from "@/lib/format"
import { DISCOUNT_WORDS } from "@/lib/discounts/words"
import type { Discount } from "@/lib/discounts/view"

interface Props {
  discounts: Discount[]
  /** What else lies between the lines and the total; 0 leaves the row out */
  other?: number
  /** "áo" or "sản phẩm" */
  piece?: string
}

/** One row of a summary per discount. Goes inside a <dl> */
export function DiscountRows({ discounts, other = 0, piece }: Props) {
  return (
    <>
      {discounts.map((d) => (
        <div key={d.code} className="flex justify-between gap-3">
          <dt className="min-w-0 text-muted-foreground wrap-anywhere">{DISCOUNT_WORDS.name(d, piece)}</dt>
          <dd className="shrink-0 font-semibold text-leaf">−{formatVND(d.amount)}</dd>
        </div>
      ))}
      {other !== 0 && (
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{DISCOUNT_WORDS.other}</dt>
          <dd className="shrink-0">{formatVND(other)}</dd>
        </div>
      )}
    </>
  )
}
