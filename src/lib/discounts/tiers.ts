import { z } from "zod"

/** "From 10 pieces in the cart: 10% off" */
export interface QuantityTier {
  from: number
  percent: number
}

const answer = z.object({ tiers: z.array(z.object({ from: z.number().int().min(1), percent: z.number().positive().max(100) })) })

/** The shop's list, smallest quantity first */
export const readTiers = (body: unknown): QuantityTier[] => [...answer.parse(body).tiers].sort((a, b) => a.from - b.from)

/** The discount a number of pieces gets */
export const tierFor = (tiers: QuantityTier[], count: number): QuantityTier | null =>
  tiers.filter((t) => t.from <= count).at(-1) ?? null

/** The next one worth buying more for */
export const nextTier = (tiers: QuantityTier[], count: number): QuantityTier | null => tiers.find((t) => t.from > count) ?? null

/** Close to what the cart will say, which rounds over all its lines and is always right */
export const afterTier = (price: number, tier: QuantityTier | null): number =>
  tier ? price - Math.round((price * tier.percent) / 100) : price

const TIER_CODE = /^GIAM-TU-(\d+)-AO$/

/** The server names a discount by quantity after the number it starts at (tshirt-backend, lib/discounts/tiers.ts) */
export function tierFrom(code: string): number | null {
  const from = TIER_CODE.exec(code)?.[1]
  return from ? Number(from) : null
}
