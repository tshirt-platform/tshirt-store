import { serverWide } from "@/lib/server-wide"

/** As in a shop that never changed it (tshirt-backend, lib/site/defaults.ts) */
export const DEFAULT_MAX_QUANTITY = 100

// Kept like the texts, and replaced together with them: code outside of components asks for it too
const kept = serverWide("max-quantity", () => ({ now: DEFAULT_MAX_QUANTITY }))

export const setMaxQuantity = (most: number): void => {
  kept.now = most
}

/** The most a customer may put in one line of the cart */
export const maxQuantity = (): number => kept.now
