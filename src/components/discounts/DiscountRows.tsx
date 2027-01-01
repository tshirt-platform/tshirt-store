import { formatVND } from "@/lib/format"
import { discountName } from "@/lib/discounts/words"
import type { Discount } from "@/lib/discounts/view"
import { t } from "@/lib/texts"

interface Props {
  discounts: Discount[]
  /** What else lies between the lines and the total; 0 leaves the row out */
  other?: number
  /** What the cart is counted in, see pieceWord */
  piece?: string
}

/** One row of a summary per discount. Goes inside a <dl> */
export function DiscountRows({ discounts, other = 0, piece }: Props) {
  return (
    <>
      {discounts.map((d) => (
        <div key={d.code} className="flex justify-between gap-3">
          <dt className="min-w-0 text-muted-foreground wrap-anywhere">{discountName(d, piece)}</dt>
          <dd className="shrink-0 font-semibold">−{formatVND(d.amount)}</dd>
        </div>
      ))}
      {other !== 0 && (
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{t("money.other")}</dt>
          <dd className="shrink-0">{formatVND(other)}</dd>
        </div>
      )}
    </>
  )
}
