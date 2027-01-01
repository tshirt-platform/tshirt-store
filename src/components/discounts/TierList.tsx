import type { QuantityTier } from "@/lib/discounts/tiers"
import { t } from "@/lib/texts"

/** The discounts by quantity, before anything is chosen. Nothing when the shop has none */
export function TierList({ tiers, piece, className }: { tiers: QuantityTier[]; piece: string; className?: string }) {
  if (tiers.length === 0) return null
  return (
    <section className={className}>
      <h2 className="font-semibold">{t("tier.title")}</h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {tiers.map((tier) => (
          <li key={tier.from} className="bg-sun px-3 py-1.5 font-semibold">{t("tier.item", { from: tier.from, noun: piece, percent: tier.percent })}</li>
        ))}
      </ul>
      <p className="mt-2 text-[15px] text-ink-2">{t("tier.note")}</p>
    </section>
  )
}
