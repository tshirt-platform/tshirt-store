"use client"

import { useEffect } from "react"
import { selectItems, useCartStore } from "@/lib/cart/cart.store"
import { itemCount, pieceWord } from "@/lib/cart/line-item"
import { tierFor, type QuantityTier } from "@/lib/discounts/tiers"
import type { GarmentContext } from "@/lib/print/garment"
import { nounOf } from "@/lib/print/garment-words"
import { useQuantityTiers } from "./useQuantityTiers"

export interface QuantityOffer {
  tiers: QuantityTier[]
  /** What the discount is counted over: the cart and the pieces being ordered */
  count: number
  inCart: number
  tier: QuantityTier | null
  piece: string
}

/** What the quantity being chosen is worth, with what is in the cart already */
export function useQuantityOffer(garment: GarmentContext): QuantityOffer {
  const tiers = useQuantityTiers()
  const items = useCartStore(selectItems)
  useEffect(() => {
    void useCartStore.getState().restore()
  }, [])
  const inCart = itemCount(items)
  const count = inCart + garment.quantity
  const shirts = nounOf(garment.shirtType) === "áo" && (items.length === 0 || pieceWord(items) === "áo")
  return { tiers, count, inCart, tier: tierFor(tiers, count), piece: shirts ? "áo" : "sản phẩm" }
}
