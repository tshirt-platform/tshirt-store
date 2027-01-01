"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useCartStore } from "@/lib/cart/cart.store"
import { afterOrderPath, findPlacedOrder, type PlacedOrder } from "@/lib/checkout/api"
import { rememberOrder } from "@/lib/checkout/remembered"
import { friendlyError } from "@/lib/errors"
import { t } from "@/lib/texts"

/** What happens once a cart is an order: show it, and only then forget the cart */
export function usePlacedOrder() {
  const router = useRouter()
  const [opening, setOpening] = useState(false)

  const show = useCallback((cartId: string, order: PlacedOrder) => {
    rememberOrder(order)
    useCartStore.getState().clear(cartId)
    router.push(afterOrderPath(order))
  }, [router])

  /** For an order whose answer never reached this browser. Returns whether it could be shown */
  const open = useCallback(async (cartId: string): Promise<boolean> => {
    setOpening(true)
    try {
      const order = await findPlacedOrder(cartId)
      if (order) show(cartId, order)
      return order !== null
    } catch (e) {
      toast.error(friendlyError(e, t("cart.error.placedOrder")))
      return false
    } finally {
      setOpening(false)
    }
  }, [show])

  return { opening, show, open }
}
