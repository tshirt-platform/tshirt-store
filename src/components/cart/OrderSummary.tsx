"use client"

import Link from "next/link"
import { ClosedNote } from "@/components/site/ClosedShop"
import { useShopStatus } from "@/components/site/SiteProvider"
import { CodeField } from "@/components/discounts/CodeField"
import { DiscountRows } from "@/components/discounts/DiscountRows"
import { TierHint } from "@/components/discounts/TierHint"
import { Button } from "@/components/ui/button"
import { useQuantityTiers } from "@/hooks/useQuantityTiers"
import type { Cart } from "@/lib/cart/api"
import { itemCount, pieceWord } from "@/lib/cart/line-item"
import { cartTotals } from "@/lib/cart/totals"
import { formatVND } from "@/lib/format"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

interface Props {
  cart: Cart
  /** The amounts are being worked out again */
  pending: boolean
}

export function OrderSummary({ cart, pending }: Props) {
  const { open } = useShopStatus()
  const tiers = useQuantityTiers()
  const count = itemCount(cart.items)
  const piece = pieceWord(cart.items)
  const { subtotal, discounts, other, total } = cartTotals(cart, false)
  return (
    <aside className="h-fit inked bg-white p-5 lg:sticky lg:top-24">
      <h2 className="display text-3xl">{t("cart.summary")}</h2>
      <TierHint tiers={tiers} count={count} piece={piece} className="mt-4" />
      <dl className={cn("mt-4 space-y-2 text-sm transition-opacity", pending && "opacity-50")} aria-busy={pending}>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">{t("cart.subtotal", { count })}</dt>
          <dd>{formatVND(subtotal)}</dd>
        </div>
        <DiscountRows discounts={discounts} other={other} piece={piece} />
        <div className="flex justify-between">
          <dt className="text-muted-foreground">{t("money.delivery")}</dt>
          <dd className="text-muted-foreground">{t("cart.delivery")}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
          <dt>{t("money.total")}</dt>
          <dd>{formatVND(total)}</dd>
        </div>
      </dl>
      <CodeField beforeDelivery />
      <ClosedNote cart className="mt-5" />
      <Button asChild={open} disabled={!open} size="lg" className="mt-5 w-full">
        {open ? <Link href="/checkout">{t("cart.checkout")}</Link> : <span>{t("closed.button")}</span>}
      </Button>
    </aside>
  )
}
