"use client"

import { useEffect } from "react"
import { selectItems, useCartStore } from "@/lib/cart/cart.store"
import { memberOf } from "@/lib/cart/groups"
import { itemCount, onlyShirts } from "@/lib/cart/line-item"
import { tierFor, type QuantityTier } from "@/lib/discounts/tiers"
import { orderedCount } from "@/lib/groups/sizes"
import type { GarmentContext } from "@/lib/print/garment"
import { isShirt } from "@/lib/print/garment-words"
import { t } from "@/lib/texts"
import { useQuantityTiers } from "./useQuantityTiers"

export interface QuantityOffer {
  tiers: QuantityTier[]
  /** What the discount is counted over: the cart and the pieces being ordered */
  count: number
  inCart: number
  tier: QuantityTier | null
  piece: string
}

/** What the quantity being chosen is worth, with what is in the cart already. `replaces`: a group that is ordered anew */
export function useQuantityOffer(garment: GarmentContext, replaces: string | null = null): QuantityOffer {
  const tiers = useQuantityTiers()
  const items = useCartStore(selectItems).filter((line) => !replaces || memberOf(line)?.id !== replaces)
  useEffect(() => {
    void useCartStore.getState().restore()
  }, [])
  const inCart = itemCount(items)
  const count = inCart + orderedCount(garment)
  const shirts = isShirt(garment.shirtType) && (items.length === 0 || onlyShirts(items))
  return { tiers, count, inCart, tier: tierFor(tiers, count), piece: shirts ? t("noun.shirt") : t("noun.product") }
}
