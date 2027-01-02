"use client"

import { Loader2 } from "lucide-react"
import { afterTier, type QuantityTier } from "@/lib/discounts/tiers"
import { formatVND } from "@/lib/format"
import { orderPrice } from "@/lib/groups/sizes"
import type { GarmentContext } from "@/lib/print/garment"
import { t } from "@/lib/texts"

interface Props {
  garment: GarmentContext
  /** How many sides are printed */
  sides: number
  /** The discount by quantity these pieces get together with those in the cart */
  tier: QuantityTier | null
  working: boolean
  onAdd: () => void
  /** An order with names: whether the list is ready, and how many pieces are made */
  names?: { ready: boolean; missing: string; done: number | null; of: number }
}

/** Price and the one button that matters, always in reach */
export function BuyBar({ garment, sides, tier, working, onAdd, names }: Props) {
  const price = orderPrice(garment, sides, names !== undefined)
  const editing = garment.editLineItemId !== null
  const chosen = names ? names.ready : garment.counts ? (price?.count ?? 0) > 0 : garment.size !== null
  const notChosen = names ? names.missing : garment.counts ? t("group.sizes.none") : t("preview.buy.sizeFirst")
  const label = garment.printBroken ? t("preview.buy.closed") : editing && (!names || chosen) ? t("preview.buy.update") : chosen ? t("preview.buy.add") : notChosen
  return (
    <div className="flex items-center gap-5 border-t-[2.5px] border-ink bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pr-6 pt-3 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 lg:px-10 lg:pb-6 lg:pt-4">
      {(!editing || names) && price !== null && (
        <p className="leading-tight">
          <span className="block text-sm text-ink-2">{price.each === null ? t("group.cart.count", { count: price.count }) : `${formatVND(price.each)} × ${price.count}`}{tier && ` − ${tier.percent}%`}</span>
          <strong className="whitespace-nowrap text-xl font-semibold tabular-nums">{formatVND(afterTier(price.total, tier))}</strong>
        </p>
      )}
      <button
        type="button"
        disabled={working || garment.printBroken || ((!editing || names !== undefined) && (!chosen || price === null))}
        onClick={onAdd}
        className="flex h-14 flex-1 items-center justify-center gap-2 bg-ink px-2 text-lg leading-tight font-semibold text-white shadow-[6px_6px_0_var(--pink)] transition-[translate,box-shadow] duration-100 active:translate-[3px] active:shadow-[3px_3px_0_var(--pink)] disabled:bg-ink-2 disabled:shadow-none"
      >
        {working && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {names && names.done !== null ? t("names.making", { done: names.done, count: names.of }) : working ? t("preview.buy.saving") : label}
      </button>
    </div>
  )
}
