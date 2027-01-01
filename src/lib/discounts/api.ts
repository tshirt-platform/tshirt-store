import { askStore } from "@/lib/backend"
import { readTiers, type QuantityTier } from "./tiers"

const TIMEOUT_MS = 10_000

/** The discounts by quantity the shop gives now, from the browser or from this server */
export const fetchTiers = async (): Promise<QuantityTier[]> => readTiers(await askStore("/quantity-discounts", { timeout: TIMEOUT_MS }))

const pathOf = (cartId: string) => `/carts/${encodeURIComponent(cartId)}/discount-code`

/** Puts a code on the cart in place of the one it had. Throws the reason when it does not work */
export async function applyCode(cartId: string, code: string): Promise<void> {
  await askStore(pathOf(cartId), { method: "POST", body: { code }, timeout: TIMEOUT_MS })
}

export async function removeCode(cartId: string): Promise<void> {
  await askStore(pathOf(cartId), { method: "DELETE", timeout: TIMEOUT_MS })
}
