"use client"

import { useEffect, useState } from "react"
import { selectItems, useCartStore } from "@/lib/cart/cart.store"
import { keepFamily, readFamily } from "@/lib/family/draft"
import { newFamily, useFamily } from "@/lib/family/family.store"
import { familyFromCart } from "@/lib/family/from-cart"
import type { GarmentContext } from "@/lib/print/garment"
import { lazyTexts } from "@/lib/texts"

const KEEP_AFTER_MS = 600
const FIRST = lazyTexts({ father: "family.first.father", mother: "family.first.mother", child: "family.first.child" })

export const firstNames = (): string[] => [FIRST.father, FIRST.mother, FIRST.child]

export type Opening = "opening" | "ready" | "gone" | "unreachable"

/** Opens the group of this page: one from the cart, the one being put together on this device, or a new one */
export function useOpenFamily(garments: GarmentContext[], first: GarmentContext, editId: string | null): Opening {
  const [state, setState] = useState<Opening>("opening")

  useEffect(() => {
    let left = false
    let timer = 0
    let stop = () => {}
    const { start, close } = useFamily.getState()
    void (async () => {
      try {
        if (!editId) {
          const kept = await readFamily()
          if (left) return
          // A product that is no longer sold takes its people along
          const people = kept?.people.filter((p) => garments.some((g) => g.productId === p.productId)) ?? []
          start(garments, kept && people.length > 0 ? { ...kept, people } : newFamily(first, firstNames()))
          stop = useFamily.subscribe(({ family }) => {
            window.clearTimeout(timer)
            if (family) timer = window.setTimeout(() => void keepFamily(family), KEEP_AFTER_MS)
          })
          return setState("ready")
        }
        await useCartStore.getState().restore()
        const cart = useCartStore.getState()
        const family = await familyFromCart(selectItems(cart), editId, garments)
        if (left) return
        if (!family) return setState(cart.cart ? "gone" : "unreachable")
        start(garments, family)
        setState("ready")
      } catch {
        if (!left) setState("unreachable")
      }
    })()
    return () => {
      left = true
      stop()
      window.clearTimeout(timer)
      close()
    }
    // The garments of a page do not change while it is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId])

  return state
}
