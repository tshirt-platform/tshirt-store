"use client"

import { useEffect } from "react"
import { selectItems, useCartStore } from "@/lib/cart/cart.store"
import { memberOf } from "@/lib/cart/groups"
import { listFromCart, useNames } from "@/lib/names/names.store"
import type { NameList } from "@/lib/names/types"
import type { GarmentContext } from "@/lib/print/garment"

/** The group of names a line being edited belongs to */
const useEditedGroup = ({ editLineItemId }: GarmentContext): string | null => {
  const line = useCartStore(selectItems).find((l) => l.id === editLineItemId)
  const member = line ? memberOf(line) : null
  return member?.kind === "names" ? member.id : null
}

/** A line already in the cart stays what it is: only a new design, or a list with names, can have places for them */
export function useCanName(garment: GarmentContext): boolean {
  const group = useEditedGroup(garment)
  return garment.editLineItemId === null || group !== null
}

/** The list of this product, or of the group opened from the cart; null until it is there */
export function useNameList(garment: GarmentContext): NameList | null {
  const { productId } = garment
  const groupId = useEditedGroup(garment)
  useEffect(() => {
    const list = groupId && listFromCart(selectItems(useCartStore.getState()), groupId)
    useNames.getState().open(productId, groupId && list ? { id: groupId, list } : undefined)
  }, [productId, groupId])
  return useNames((s) => (s.productId === productId && s.groupId === groupId ? s.list : null))
}
