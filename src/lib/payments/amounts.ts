import type { PaymentOption } from "./api"

const THOUSAND = 1000

/** The same rounding as the server (tshirt-backend, lib/transfer/plans.ts), so checkout shows what will be asked for */
export function depositOf(total: number, percent: number): number {
  const rounded = Math.round((total * percent) / 100 / THOUSAND) * THOUSAND
  return Math.min(total, Math.max(THOUSAND, rounded))
}

/** What is transferred before printing, and what is handed to the courier */
export function splitTotal(option: PaymentOption, exact: number): { now: number; later: number } {
  // Nobody can transfer part of a dong, so the server rounds a discounted total too
  const total = Math.round(exact)
  if (option.id === "cod" || total <= 0) return { now: 0, later: total }
  const now = option.id === "full" ? total : depositOf(total, option.percent ?? 50)
  return { now, later: total - now }
}
