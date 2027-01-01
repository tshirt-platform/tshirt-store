"use client"

import { useEffect } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { CartItem } from "@/components/cart/CartItem"
import { CartSkeleton } from "@/components/cart/CartSkeleton"
import { EmptyCart } from "@/components/cart/EmptyCart"
import { OrderSummary } from "@/components/cart/OrderSummary"
import { PlacedOrderNotice } from "@/components/cart/PlacedOrderNotice"
import { useCartStore, selectItems } from "@/lib/cart/cart.store"
import { friendlyError } from "@/lib/errors"
import { t } from "@/lib/texts"

export default function CartPage() {
  const status = useCartStore((s) => s.status)
  const error = useCartStore((s) => s.error)
  const busyLineId = useCartStore((s) => s.busyLineId)
  const items = useCartStore(selectItems)
  const cart = useCartStore((s) => s.cart)
  const pending = useCartStore((s) => s.pending > 0)
  const { hydrate, setQuantity, remove } = useCartStore.getState()

  useEffect(() => {
    void useCartStore.getState().hydrate()
  }, [])

  const run = (task: Promise<void>) => task.catch((e: unknown) =>
    toast.error(friendlyError(e, t("cart.error.update")))
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <h1 className="mb-6 display text-6xl lg:text-8xl">{t("cart.title")}</h1>

      <PlacedOrderNotice />

      {(status === "idle" || status === "loading") && items.length === 0 && <CartSkeleton />}

      {status === "error" && (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" onClick={() => void hydrate()}>{t("cart.retry")}</Button>
        </div>
      )}

      {status === "ready" && items.length === 0 && <EmptyCart />}

      {cart && items.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <ul className="space-y-3">
            {items.map((line) => (
              <CartItem
                key={line.id}
                line={line}
                busy={busyLineId === line.id}
                onQuantity={(q) => void run(setQuantity(line.id, q))}
                onRemove={() => void run(remove(line.id))}
              />
            ))}
          </ul>
          <OrderSummary cart={cart} pending={pending} />
        </div>
      )}
    </div>
  )
}
