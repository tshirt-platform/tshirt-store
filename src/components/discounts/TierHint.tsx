import { nextTier, tierFor, type QuantityTier } from "@/lib/discounts/tiers"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

interface Props {
  tiers: QuantityTier[]
  /** Everything that counts: what is in the cart, and what is about to go into it */
  count: number
  /** How many of those are in the cart already, when the customer cannot see that on this page */
  inCart?: number
  /** What the cart is counted in, see pieceWord */
  piece: string
  className?: string
}

/** What the quantity gives now, and how many more the next discount takes */
export function TierHint({ tiers, count, inCart = 0, piece, className }: Props) {
  const reached = tierFor(tiers, count)
  const next = nextTier(tiers, count)
  if (count === 0 || (!reached && !next)) return null
  return (
    <p role="status" className={cn("bg-sun px-3 py-2.5 text-[15px] leading-snug", className)}>
      {reached && <span className="block">{t("tier.reached", { percent: reached.percent })}</span>}
      {next && <span className="block font-semibold">{t("tier.more", { count: next.from - count, noun: piece, percent: next.percent })}</span>}
      {inCart > 0 && <span className="block text-sm">{t("tier.inCart", { count: inCart, noun: piece })}</span>}
    </p>
  )
}
