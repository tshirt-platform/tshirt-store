import { env } from "@/lib/env"
import { readTiers, type QuantityTier } from "./tiers"
import { DISCOUNT_WORDS } from "./words"

const TIMEOUT_MS = 10_000

const call = (path: string, init: RequestInit = {}) =>
  fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  })

/** The discounts by quantity the shop gives now, from the browser or from this server */
export async function fetchTiers(): Promise<QuantityTier[]> {
  const res = await call("/store/quantity-discounts")
  if (!res.ok) throw new Error(`The backend answered ${res.status}`)
  return readTiers(await res.json())
}

async function change(cartId: string, init: RequestInit, fallback: string): Promise<void> {
  const res = await call(`/store/carts/${encodeURIComponent(cartId)}/discount-code`, init)
  if (res.ok) return
  const body = (await res.json().catch(() => ({}))) as { message?: string }
  // Only the answers written for customers; a fault of the server speaks English
  throw new Error(res.status < 500 && body.message ? body.message : fallback)
}

/** Puts a code on the cart in place of the one it had. Throws the reason when it does not work */
export const applyCode = (cartId: string, code: string): Promise<void> =>
  change(cartId, { method: "POST", body: JSON.stringify({ code }) }, DISCOUNT_WORDS.failed)

export const removeCode = (cartId: string): Promise<void> => change(cartId, { method: "DELETE" }, DISCOUNT_WORDS.notRemoved)
