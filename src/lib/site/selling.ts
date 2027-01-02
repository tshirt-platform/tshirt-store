import { serverWide } from "@/lib/server-wide"

/** What the shop decided about ordering. The backend holds to it; here it is for telling customers beforehand */
export interface Selling {
  /** The most of one line in a cart */
  maxQuantity: number
  /** On top of the price of each piece, in dong */
  secondSideFee: number
  nameFee: number
  /** The most pieces in a group of different prints */
  maxGroup: number
  /** A group of so many pieces is paid ahead; 0 when none is */
  groupDepositFrom: number
}

/** As in a shop that never changed it (tshirt-backend, lib/site/defaults.ts) */
export const DEFAULT_SELLING: Selling = { maxQuantity: 100, secondSideFee: 0, nameFee: 10_000, maxGroup: 50, groupDepositFrom: 5 }

// Kept like the texts, and replaced together with them: code outside of components asks for it too
const kept = serverWide("selling", () => ({ now: DEFAULT_SELLING }))

export const setSelling = (selling: Selling): void => {
  kept.now = selling
}

export const sellingRules = (): Selling => kept.now

/** The most a customer may put in one line of the cart */
export const maxQuantity = (): number => kept.now.maxQuantity
