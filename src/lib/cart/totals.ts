import { discountsOf, sumOf, type Discount } from "@/lib/discounts/view"
import type { Cart } from "./api"
import { cartSubtotal } from "./line-item"

export interface CartTotals {
  /** The lines at their own price */
  subtotal: number
  discounts: Discount[]
  /** Before a code for the delivery fee; null while no way of delivery is on the cart */
  shipping: number | null
  /** Anything else between the lines above and the total, such as a tax */
  other: number
  total: number
}

/**
 * The amounts of a cart as the server worked them out. Nothing is calculated here that a customer pays.
 * The cart page leaves the delivery out: it is chosen at checkout.
 */
export function cartTotals(cart: Cart, withShipping: boolean): CartTotals {
  const methods = withShipping ? (cart.shipping_methods ?? []) : []
  const subtotal = Math.round(cart.item_subtotal ?? cartSubtotal(cart.items))
  const discounts = discountsOf(cart.items, methods)
  const shipping = methods.length > 0 ? Math.round(cart.original_shipping_total ?? 0) : null
  const listed = Math.max(0, subtotal - sumOf(discounts) + (shipping ?? 0))
  const total = Math.round((withShipping ? cart.total : cart.item_total) ?? listed)
  return { subtotal, discounts, shipping, other: total - listed, total }
}

/** The code a customer typed, as opposed to what the shop gives by itself */
export const typedCode = (cart: Cart | null): string | null =>
  cart?.promotions?.find((p) => p.code && !p.is_automatic)?.code ?? null
