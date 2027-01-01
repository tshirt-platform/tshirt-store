"use client"

import { Button } from "@/components/ui/button"
import { usePlacedOrder } from "@/hooks/usePlacedOrder"
import { useCartStore } from "@/lib/cart/cart.store"
import { t } from "@/lib/texts"

/** An order went through while the page never got the answer. The customer has to see it, and pay for it */
export function PlacedOrderNotice() {
  const cartId = useCartStore((s) => s.placedCartId)
  const { open, opening } = usePlacedOrder()
  if (!cartId) return null
  return (
    <section role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 border-[2.5px] border-ink bg-sun p-4">
      <p className="font-semibold">{t("cart.placed")}</p>
      <Button disabled={opening} onClick={() => void open(cartId)}>{opening ? t("cart.placed.opening") : t("cart.placed.open")}</Button>
    </section>
  )
}
