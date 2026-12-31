"use client"

import { createContext, useCallback, useContext, useOptimistic, useTransition, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { hrefOf, type ShopQuery } from "@/lib/product/shop-query"

interface Shop {
  /** What was asked for last, before the products for it have arrived */
  query: ShopQuery
  pending: boolean
  /** Asks for something else, from its first page on. `replace` leaves no step for Back */
  ask: (change: Partial<ShopQuery>, options?: { replace?: boolean }) => void
}

const ShopContext = createContext<Shop | null>(null)

export function ShopProvider({ query, children }: { query: ShopQuery; children: ReactNode }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  // A second choice made while the first is under way adds to it
  const [asked, setAsked] = useOptimistic(query)

  const ask = useCallback<Shop["ask"]>(
    (change, { replace = false } = {}) => {
      const next = { ...asked, page: 1, ...change }
      startTransition(() => {
        setAsked(next)
        router[replace ? "replace" : "push"](hrefOf(next), { scroll: false })
      })
    },
    [asked, router, setAsked]
  )

  return <ShopContext value={{ query: asked, pending, ask }}>{children}</ShopContext>
}

export function useShop(): Shop {
  const shop = useContext(ShopContext)
  if (!shop) throw new Error("useShop needs a ShopProvider around it")
  return shop
}
