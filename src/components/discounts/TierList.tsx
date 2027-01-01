import type { QuantityTier } from "@/lib/discounts/tiers"
import { DISCOUNT_WORDS } from "@/lib/discounts/words"

/** The discounts by quantity, before anything is chosen. Nothing when the shop has none */
export function TierList({ tiers, piece, className }: { tiers: QuantityTier[]; piece: string; className?: string }) {
  if (tiers.length === 0) return null
  return (
    <section className={className}>
      <h2 className="font-semibold">{DISCOUNT_WORDS.tiersTitle}</h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {tiers.map((tier) => (
          <li key={tier.from} className="bg-sun px-3 py-1.5 font-semibold">{DISCOUNT_WORDS.tier(tier, piece)}</li>
        ))}
      </ul>
      <p className="mt-2 text-[15px] text-ink-2">{DISCOUNT_WORDS.tiersNote}</p>
    </section>
  )
}
