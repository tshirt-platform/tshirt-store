"use client"

import { useEffect } from "react"
import { create } from "zustand"
import { fetchTiers } from "@/lib/discounts/api"
import type { QuantityTier } from "@/lib/discounts/tiers"

const FRESH_MS = 60_000
const NONE: QuantityTier[] = []
const useTiers = create<{ tiers: QuantityTier[]; at: number }>(() => ({ tiers: NONE, at: 0 }))

/** The discounts by quantity, for the cart and the preview. Nothing is shown while they are not known */
export function useQuantityTiers(): QuantityTier[] {
  useEffect(() => {
    if (Date.now() - useTiers.getState().at < FRESH_MS) return
    useTiers.setState({ at: Date.now() })
    fetchTiers().then(
      (tiers) => useTiers.setState({ tiers }),
      // Only a hint is missing; the cart has the right price either way
      () => useTiers.setState({ at: 0 })
    )
  }, [])
  return useTiers((s) => s.tiers)
}
