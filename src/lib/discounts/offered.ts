import { fetchTiers } from "./api"
import type { QuantityTier } from "./tiers"

/** Next's own cache would show the old list once more after it ran out (see lib/templates/list.ts) */
const FRESH_MS = 30_000
/** A product page must not wait long for something it can do without */
const WAIT_MS = 1500

let kept: { at: number; tiers: QuantityTier[] } | null = null

/** For pages drawn on this server. Empty when the shop has none or the backend does not answer in time */
export async function offeredTiers(): Promise<QuantityTier[]> {
  if (kept && Date.now() - kept.at < FRESH_MS) return kept.tiers
  const asked = fetchTiers().then(
    (tiers) => {
      kept = { at: Date.now(), tiers }
      return tiers
    },
    (e: unknown) => {
      console.error("[quantity-discounts]", e)
      return []
    }
  )
  return Promise.race([asked, new Promise<QuantityTier[]>((resolve) => setTimeout(() => resolve([]), WAIT_MS))])
}
