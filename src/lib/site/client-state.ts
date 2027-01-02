import type { DesignSettings } from "./design"
import type { Selling } from "./selling"
import type { Announcement, ShopStatus } from "./types"

/** What the browser has to know of the shop's content besides what is already drawn */
export interface ShopState {
  status: ShopStatus
  announcement: Announcement | null
  /** Usable overrides only */
  texts: Record<string, string>
  design: DesignSettings
  selling: Selling
}

/** As it is now; null when it cannot be had, and what is known then stays */
export async function fetchShopState(signal: AbortSignal): Promise<ShopState | null> {
  try {
    const res = await fetch("/api/site", { signal, cache: "no-store" })
    if (!res.ok) return null
    const { status, announcement = null, texts, selling, design } = (await res.json()) as Partial<ShopState>
    return typeof status?.open === "boolean" && texts && selling && design ? { status, announcement, texts, selling, design } : null
  } catch {
    return null
  }
}
