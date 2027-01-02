import { askStore } from "@/lib/backend"
import * as discounts from "@/lib/discounts/api"
import { ShownError } from "@/lib/errors"
import { medusa } from "@/lib/medusa"
import { t } from "@/lib/texts"
import type { CartLine } from "./line-item"

export interface Cart {
  id: string
  currency_code: string
  items: CartLine[]
  completed_at?: string | null
  promotions?: { code?: string | null; is_automatic?: boolean }[] | null
  shipping_methods?: { shipping_option_id?: string | null; adjustments?: CartLine["adjustments"] }[] | null
  /** Amounts as the server worked them out; see lib/cart/totals.ts */
  item_subtotal?: number | null
  item_total?: number | null
  original_shipping_total?: number | null
  total?: number | null
}

/** The product's settings come along: they say whether a saved design can still be printed */
const WITH_PRODUCT = { fields: "*items.product" }

const CART_KEY = "tshirt_cart_id"

// Storage can throw (private windows, blocked cookies); the cart then lives for the visit only
export function readStoredCartId(): string | null {
  try {
    return window.localStorage.getItem(CART_KEY)
  } catch {
    return null
  }
}

export function storeCartId(id: string | null): void {
  try {
    if (id) window.localStorage.setItem(CART_KEY, id)
    else window.localStorage.removeItem(CART_KEY)
  } catch {
    // ignore
  }
}

const PLACED_KEY = "tshirt_placed_cart"

/** A cart that became an order while this browser never got the answer: the customer has yet to see that order */
export function readPlacedCartId(): string | null {
  try {
    return window.localStorage.getItem(PLACED_KEY)
  } catch {
    return null
  }
}

/** The order of this cart is on screen: neither the cart nor the reminder is needed any more */
export function forgetCart(id: string): void {
  try {
    for (const key of [CART_KEY, PLACED_KEY]) {
      // Another tab may have started a new cart in the meantime
      if (window.localStorage.getItem(key) === id) window.localStorage.removeItem(key)
    }
  } catch {
    // ignore
  }
}

function markPlaced(id: string): void {
  forgetCart(id)
  try {
    window.localStorage.setItem(PLACED_KEY, id)
  } catch {
    // ignore
  }
}

const asCart = (c: unknown): Cart => {
  const cart = c as Cart
  return { ...cart, items: cart.items ?? [] }
}

/** Whether the cart has become an order. Not known counts as no */
export async function isPlaced(id: string): Promise<boolean> {
  try {
    const { cart } = await medusa.store.cart.retrieve(id)
    if (!(cart as unknown as Cart).completed_at) return false
    markPlaced(id)
    return true
  } catch {
    return false
  }
}

/** The stored cart if it is still open; never creates one, so browsing does not litter carts */
export async function loadExistingCart(): Promise<Cart | null> {
  const id = readStoredCartId()
  if (!id) return null
  try {
    const { cart } = await medusa.store.cart.retrieve(id, WITH_PRODUCT)
    if (!cart) return null
    if (!(cart as unknown as Cart).completed_at) return asCart(cart)
    markPlaced(id)
  } catch {
    // unknown or expired cart
  }
  return null
}

async function createCart(): Promise<Cart> {
  const { regions } = await medusa.store.region.list({ limit: 1 })
  if (regions.length === 0) throw new ShownError(t("cart.error.noRegion"))
  const { cart } = await medusa.store.cart.create({ region_id: regions[0].id }, WITH_PRODUCT)
  storeCartId(cart.id)
  return asCart(cart)
}

/** The visitor's open cart, or a new one when there is none, it is gone, or it was already ordered */
export async function loadOrCreateCart(): Promise<Cart> {
  return (await loadExistingCart()) ?? createCart()
}

const linesPath = (cartId: string, lineId?: string) =>
  `/carts/${encodeURIComponent(cartId)}/line-items${lineId ? `/${encodeURIComponent(lineId)}` : ""}?fields=${WITH_PRODUCT.fields}`

/** Not through the SDK, like updateLine: a refusal has to keep its code */
export async function addLine(
  cartId: string,
  input: { variantId: string; quantity: number; metadata?: Record<string, unknown> }
): Promise<Cart> {
  const body = { variant_id: input.variantId, quantity: input.quantity, metadata: input.metadata }
  const { cart } = await askStore<{ cart: Cart }>(linesPath(cartId), { method: "POST", body })
  return asCart(cart)
}

export async function updateLine(
  cartId: string,
  lineId: string,
  body: { quantity: number; metadata?: Record<string, unknown> }
): Promise<Cart> {
  const { cart } = await askStore<{ cart: Cart }>(linesPath(cartId, lineId), { method: "POST", body })
  return asCart(cart)
}

export async function removeLine(cartId: string, lineId: string): Promise<Cart> {
  const res = await medusa.store.cart.deleteLineItem(cartId, lineId, WITH_PRODUCT)
  return asCart((res as { parent?: unknown }).parent ?? res)
}

/**
 * Has the server work the discounts out again. It does so whenever a cart changes, but the shop may have changed a
 * discount, or a code may have ended, since this one last did.
 */
export async function refreshDiscounts(cartId: string): Promise<Cart> {
  const { cart } = await medusa.store.cart.update(cartId, {}, WITH_PRODUCT)
  return asCart(cart)
}

export async function setDelivery(cartId: string, optionId: string): Promise<Cart> {
  const { cart } = await medusa.store.cart.addShippingMethod(cartId, { option_id: optionId }, WITH_PRODUCT)
  return asCart(cart)
}

/** Codes counted per customer go by the email, which at checkout is only in the form so far */
export async function enterCode(cartId: string, code: string, email: string | null): Promise<Cart> {
  if (email) await medusa.store.cart.update(cartId, { email })
  await discounts.applyCode(cartId, code)
  return retrieve(cartId)
}

export async function dropCode(cartId: string): Promise<Cart> {
  await discounts.removeCode(cartId)
  return retrieve(cartId)
}

export interface GroupItem {
  variant_id: string
  quantity: number
  metadata: Record<string, unknown>
}

const groupPath = (cartId: string, groupId: string) => `/carts/${encodeURIComponent(cartId)}/groups/${encodeURIComponent(groupId)}`

/** Puts a group in the cart in place of what it had there: all of it or, when refused, nothing */
export async function putGroup(cartId: string, groupId: string, items: GroupItem[]): Promise<Cart> {
  await askStore(groupPath(cartId, groupId), { method: "PUT", body: { items } })
  return retrieve(cartId)
}

export async function removeGroup(cartId: string, groupId: string): Promise<Cart> {
  await askStore(groupPath(cartId, groupId), { method: "DELETE" })
  return retrieve(cartId)
}

async function retrieve(cartId: string): Promise<Cart> {
  const { cart } = await medusa.store.cart.retrieve(cartId, WITH_PRODUCT)
  return asCart(cart)
}
