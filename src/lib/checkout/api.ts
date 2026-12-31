import { medusa } from "@/lib/medusa"
import { isNetworkError } from "@/lib/errors"
import { splitTotal } from "@/lib/payments/amounts"
import { fetchTransferPayment, paymentPath, type PayMethod, type PaymentOption } from "@/lib/payments/api"
import type { CheckoutFormValues } from "./schema"

export interface ShippingChoice {
  id: string
  name: string
  description: string
  amount: number
}

export interface PlacedOrder {
  id: string
  displayId: number | null
  email: string | null
  currency: string
  subtotal: number
  shippingTotal: number
  total: number
  payment: PayMethod
  /** What is transferred first; the rest is paid on delivery */
  transferFirst: number
  address: {
    name: string
    phone: string
    line: string
    ward: string
    province: string
  } | null
  items: { id: string; title: string; quantity: number; unitPrice: number; thumbnail: string | null }[]
}

export interface PlaceOrderInput {
  cartId: string
  form: CheckoutFormValues
  provinceName: string
  wardName: string
  shippingOptionId: string
  payment: PaymentOption
}

const VN = "vn"

/** Cheapest first; the store ships to one country, so the options do not depend on the address form */
export async function listShippingChoices(cartId: string): Promise<ShippingChoice[]> {
  const { shipping_options } = await medusa.store.fulfillment.listCartOptions({ cart_id: cartId })
  return (shipping_options as RawShippingOption[])
    .map((o) => ({
      id: o.id,
      name: o.name,
      description: o.type?.description ?? "",
      amount: o.amount ?? o.calculated_price?.calculated_amount ?? 0,
    }))
    .sort((a, b) => a.amount - b.amount)
}

export function toShippingAddress(form: CheckoutFormValues, provinceName: string, wardName: string) {
  return {
    first_name: form.fullName.trim(),
    last_name: "",
    phone: form.phone.trim(),
    address_1: form.addressLine.trim(),
    address_2: wardName,
    city: provinceName,
    province: provinceName,
    country_code: VN,
  }
}

/** The slice of Medusa's completed order this store reads */
export interface CompletedOrder {
  id: string
  display_id?: number | null
  email?: string | null
  currency_code: string
  item_subtotal?: number
  subtotal?: number
  shipping_total?: number
  total: number
  shipping_address?: {
    first_name?: string | null
    last_name?: string | null
    phone?: string | null
    address_1?: string | null
    address_2?: string | null
    city?: string | null
  } | null
  items?: { id: string; title: string; quantity: number; unit_price: number; thumbnail?: string | null }[] | null
}

interface RawShippingOption {
  id: string
  name: string
  amount?: number | null
  calculated_price?: { calculated_amount?: number | null } | null
  type?: { description?: string | null } | null
}

type Paid = Pick<PlacedOrder, "payment" | "transferFirst">

export function summarizeOrder(order: CompletedOrder, wardName: string, provinceName: string, paid: Paid): PlacedOrder {
  const a = order.shipping_address
  return {
    id: order.id,
    displayId: order.display_id ?? null,
    email: order.email ?? null,
    currency: order.currency_code,
    subtotal: order.item_subtotal ?? order.subtotal ?? 0,
    shippingTotal: order.shipping_total ?? 0,
    total: Math.round(order.total),
    ...paid,
    address: a
      ? {
          name: [a.first_name, a.last_name].filter(Boolean).join(" "),
          phone: a.phone ?? "",
          line: a.address_1 ?? "",
          ward: a.address_2 || wardName,
          province: a.city || provinceName,
        }
      : null,
    items: (order.items ?? []).map((i) => ({
      id: i.id,
      title: i.title,
      quantity: i.quantity,
      unitPrice: i.unit_price,
      thumbnail: i.thumbnail ?? null,
    })),
  }
}

/**
 * Address → shipping → payment session → complete. A transfer is paid after the order exists, on its own page.
 * Throws with a message the customer can read.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlacedOrder> {
  try {
    return await order(input)
  } catch (e) {
    // The order may exist all the same: its answer got lost, or another tab placed it
    const placed = await findPlacedOrder(input.cartId).catch((again: unknown) => {
      throw isNetworkError(e) ? e : again
    })
    if (placed) return placed
    throw e
  }
}

async function order(input: PlaceOrderInput): Promise<PlacedOrder> {
  const { cartId, form, provinceName, wardName, shippingOptionId, payment } = input
  const address = toShippingAddress(form, provinceName, wardName)
  // The server refuses the order when the deposit is no longer the one the customer was shown
  const metadata = {
    ...(form.note ? { note: form.note } : {}),
    ...(payment.id === "deposit" ? { deposit_percent: payment.percent } : {}),
  }

  await medusa.store.cart.update(cartId, {
    email: form.email.trim(),
    shipping_address: address,
    billing_address: address,
    ...(Object.keys(metadata).length > 0 ? { metadata } : {}),
  })
  await medusa.store.cart.addShippingMethod(cartId, { option_id: shippingOptionId })

  const { cart } = await medusa.store.cart.retrieve(cartId)
  await medusa.store.payment.initiatePaymentSession(cart, { provider_id: payment.provider_id })

  const completed = await completeCart(cartId)
  return summarizeOrder(completed, wardName, provinceName, {
    payment: payment.id, transferFirst: splitTotal(payment, completed.total).now,
  })
}

/** Completing a cart again returns the order it became */
async function completeCart(cartId: string): Promise<CompletedOrder> {
  const result = await medusa.store.cart.complete(cartId)
  if (result.type !== "order") {
    throw new Error(result.error?.message ?? "Không hoàn tất được đơn hàng")
  }
  return result.order as unknown as CompletedOrder
}

/** The order a cart has already become, paid the way it was placed; null while the cart is still open */
export async function findPlacedOrder(cartId: string): Promise<PlacedOrder | null> {
  const { cart } = await medusa.store.cart.retrieve(cartId)
  if (!(cart as { completed_at?: string | null }).completed_at) return null
  const completed = await completeCart(cartId)
  const transfer = await fetchTransferPayment(completed.id)
  return summarizeOrder(completed, "", "", { payment: transfer?.plan ?? "cod", transferFirst: transfer?.due ?? 0 })
}

/** Where to go once an order exists: to the transfer, unless there is nothing to transfer */
export const afterOrderPath = (placed: Pick<PlacedOrder, "id" | "transferFirst">): string =>
  placed.transferFirst > 0 ? paymentPath(placed.id) : `/checkout/success?orderId=${encodeURIComponent(placed.id)}`
