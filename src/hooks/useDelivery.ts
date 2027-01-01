"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { useCartStore } from "@/lib/cart/cart.store"
import { listShippingChoices, type ShippingChoice } from "@/lib/checkout/shipping"
import { friendlyError } from "@/lib/errors"
import { t } from "@/lib/texts"

/**
 * The ways of delivery and the one that is chosen: the cheapest until the customer picks. The choice goes onto the
 * cart at once, because only the server knows the total that comes with it.
 */
export function useDelivery() {
  const cartId = useCartStore((s) => s.cart?.id ?? null)
  const onCart = useCartStore((s) => s.cart?.shipping_methods?.[0]?.shipping_option_id ?? null)
  const [choices, setChoices] = useState<ShippingChoice[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)

  const choose = useCallback((id: string) => {
    setPicked(id)
    useCartStore.getState().setDelivery(id).catch((e: unknown) => {
      // Back to the one the amounts belong to
      setPicked(null)
      toast.error(friendlyError(e, t("checkout.error.chooseShipping")))
    })
  }, [])

  useEffect(() => {
    if (!cartId) return
    let live = true
    listShippingChoices(cartId)
      .then((list) => {
        if (!live) return
        setChoices(list)
        const current = useCartStore.getState().cart?.shipping_methods?.[0]?.shipping_option_id
        // Chosen on an earlier visit, unless the shop does not offer it any more
        if (list.length > 0 && !list.some((c) => c.id === current)) choose(list[0].id)
      })
      .catch((e: unknown) => live && setError(friendlyError(e, t("checkout.error.shipping"))))
    return () => {
      live = false
    }
  }, [cartId, choose])

  const id = picked ?? onCart
  return { choices, error, id: choices?.some((c) => c.id === id) ? id : null, onCart: id !== null && id === onCart, choose }
}
