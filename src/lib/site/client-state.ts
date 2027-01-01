import type { DesignSettings } from "./design"
import type { ShopStatus } from "./types"

/** What the browser has to know of the shop's content besides what is already drawn */
export interface ShopState {
  status: ShopStatus
  /** Usable overrides only */
  texts: Record<string, string>
  design: DesignSettings
  /** See maxQuantity() */
  maxQuantity: number
}

/** As it is now; null when it cannot be had, and what is known then stays */
export async function fetchShopState(signal: AbortSignal): Promise<ShopState | null> {
  try {
    const res = await fetch("/api/site", { signal, cache: "no-store" })
    if (!res.ok) return null
    const { status, texts, maxQuantity, design } = (await res.json()) as Partial<ShopState>
    return typeof status?.open === "boolean" && texts && maxQuantity && design ? { status, texts, maxQuantity, design } : null
  } catch {
    return null
  }
}
