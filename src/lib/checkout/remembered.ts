import { rememberLookup } from "@/lib/orders/api"
import type { PlacedOrder } from "./api"

const LAST_ORDER_KEY = "tshirt_last_order"

/** The store API only shows an order to a signed-in customer, so the success page reads the order it was just given */
export function rememberOrder(order: PlacedOrder): void {
  try {
    window.sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order))
  } catch {
    // the page then shows the order number alone
  }
  // The customer who just ordered can open tracking without typing the email again
  if (order.email) rememberLookup(order.id, order.email)
}

/** The stored order as text: a string is a stable snapshot for useSyncExternalStore, a parsed object is not */
export function readRememberedOrder(): string | null {
  try {
    return window.sessionStorage.getItem(LAST_ORDER_KEY)
  } catch {
    return null
  }
}

export function parseRememberedOrder(raw: string | null, id: string): PlacedOrder | null {
  if (!raw) return null
  try {
    const order = JSON.parse(raw) as PlacedOrder
    return order.id === id ? order : null
  } catch {
    return null
  }
}

export const recallOrder = (id: string): PlacedOrder | null => parseRememberedOrder(readRememberedOrder(), id)
