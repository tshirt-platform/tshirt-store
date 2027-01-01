import { refusalText, type Refusal } from "@/lib/refusals"
import { t } from "@/lib/texts"

/** Browsers report a failed network call as a TypeError with one of these messages */
const NETWORK_MESSAGES = /failed to fetch|networkerror|load failed|network request failed/i

export function isNetworkError(e: unknown): boolean {
  return (e instanceof TypeError && NETWORK_MESSAGES.test(e.message)) || (e instanceof Error && e.name === "TimeoutError")
}

/** Carries a text of the catalog, so it may be shown as it is, in whatever words the shop put there */
export class ShownError extends Error {
  override name = "ShownError"
}

/** The backend answered, but not with what was asked for */
export class BackendError extends Error {
  override name = "BackendError"
  constructor(readonly status: number, readonly refusal: Refusal) {
    super(refusal.message ?? "")
  }
}

const VIETNAMESE = /[À-ÖØ-öø-ỹ]/
/** Medusa's own words when a cart asks for more than there is */
const NO_STOCK = /required inventory|insufficient.inventory/i

/**
 * What a customer may read about an error: our text for what we know, a message that was written in Vietnamese, and
 * otherwise the fallback. Browsers and libraries speak English, and "Failed to fetch" helps nobody.
 */
export function friendlyError(e: unknown, fallback: string): string {
  if (isNetworkError(e)) return t("fault.network")
  if (!(e instanceof Error)) return fallback
  if (e instanceof ShownError) return e.message || fallback
  const known = e instanceof BackendError ? refusalText(e.refusal) : null
  if (known) return known
  if (NO_STOCK.test(e.message)) return t("fault.stock")
  return VIETNAMESE.test(e.message) ? e.message : fallback
}
