import { tierFrom } from "./tiers"

export interface Discount {
  code: string
  /** For a discount by quantity: the number of pieces it starts at */
  tier_from: number | null
  amount: number
}

interface Discounted {
  adjustments?: { code?: string | null; amount?: number | null }[] | null
}

/** What each code takes off, over all lines given */
export function discountsOf(...groups: (Discounted[] | null | undefined)[]): Discount[] {
  const sums = new Map<string, number>()
  for (const line of groups.flatMap((g) => g ?? [])) {
    for (const a of line.adjustments ?? []) if (a.code) sums.set(a.code, (sums.get(a.code) ?? 0) + Number(a.amount ?? 0))
  }
  return [...sums]
    .map(([code, amount]) => ({ code, tier_from: tierFrom(code), amount: Math.round(amount) }))
    .filter((d) => d.amount > 0)
    // The discount by quantity is worked out first, so it is also read first
    .sort((a, b) => Number(b.tier_from !== null) - Number(a.tier_from !== null))
}

export const sumOf = (discounts: Discount[]): number => discounts.reduce((n, d) => n + d.amount, 0)
