import type { GroupMember } from "@tshirt-platform/shared"
import type { GroupItem } from "@/lib/cart/api"
import { buildCartMetadata, type UploadedSide } from "@/lib/design/save"
import { findVariant } from "@/lib/product/variants"
import { isSizeAvailable, sizesOf, unitPrice, type GarmentContext } from "@/lib/print/garment"
import { sellingRules } from "@/lib/site/selling"

export interface SizePieces {
  size: string
  variantId: string
  quantity: number
  /** Null when the shop has no price for it */
  price: number | null
}

/** What is being ordered, size by size. Sizes not made in the chosen colour are left out */
export function piecesOf(garment: GarmentContext): SizePieces[] {
  const { counts, variants, color, size, variantId, quantity } = garment
  if (!counts) return size && variantId ? [{ size, variantId, quantity, price: unitPrice(garment) }] : []
  return sizesOf(garment).flatMap((s) => {
    const variant = findVariant(variants, color.name, s)
    return counts[s] > 0 && variant && isSizeAvailable(garment, s) ? [{ size: s, variantId: variant.id, quantity: counts[s], price: variant.price }] : []
  })
}

/** How many pieces the discount by quantity counts */
export const orderedCount = (garment: GarmentContext): number =>
  garment.counts ? piecesOf(garment).reduce((n, p) => n + p.quantity, 0) : garment.quantity

export interface OrderPrice {
  /** Before the discount by quantity */
  total: number
  count: number
  /** Price of one, when all cost the same */
  each: number | null
  /** What printing a second side adds to each piece; in `each` and `total` already */
  secondSide: number
  /** What a name or a number adds to each piece; in them too */
  name: number
}

/** What the pieces cost with this many printed sides. Null while it is not known; the cart has the last word */
export function orderPrice(garment: GarmentContext, sides: number, named = false): OrderPrice | null {
  const secondSide = Math.max(0, sides - 1) * sellingRules().secondSideFee
  const name = named ? sellingRules().nameFee : 0
  const pieces = piecesOf(garment)
  // Until a size is picked any piece of the product stands in
  const priced = pieces.length > 0 || garment.counts ? pieces : [{ quantity: garment.quantity, price: unitPrice(garment) }]
  const prices = priced.flatMap((p) => (p.price === null ? [] : [p.price + secondSide + name]))
  if (prices.length === 0 || prices.length < priced.length) return null
  return {
    total: priced.reduce((sum, p, i) => sum + prices[i] * p.quantity, 0),
    count: priced.reduce((n, p) => n + p.quantity, 0),
    each: new Set(prices).size === 1 ? prices[0] : null,
    secondSide,
    name,
  }
}

/** One uploaded design for several sizes, as the lines of one group */
export function sizesGroup(id: string, garment: GarmentContext, uploaded: UploadedSide[]): GroupItem[] {
  return piecesOf(garment).map(({ size, variantId, quantity }, i) => {
    const group: GroupMember = { id, kind: "sizes", label: null, no: i + 1, member: null, print_name: null, print_number: null }
    return { variant_id: variantId, quantity, metadata: { ...buildCartMetadata({ ...garment, size }, uploaded), group } }
  })
}
