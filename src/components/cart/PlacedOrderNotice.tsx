"use client"

import { Button } from "@/components/ui/button"
import { usePlacedOrder } from "@/hooks/usePlacedOrder"
import { useCartStore } from "@/lib/cart/cart.store"

/** An order went through while the page never got the answer. The customer has to see it, and pay for it */
export function PlacedOrderNotice() {
  const cartId = useCartStore((s) => s.placedCartId)
  const { open, opening } = usePlacedOrder()
  if (!cartId) return null
  return (
    <section role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 border-[2.5px] border-ink bg-sun p-4">
      <p className="font-semibold">Giỏ hàng trước của bạn đã đặt thành đơn.</p>
      <Button disabled={opening} onClick={() => void open(cartId)}>{opening ? "Đang mở…" : "Xem đơn vừa đặt"}</Button>
    </section>
  )
}
