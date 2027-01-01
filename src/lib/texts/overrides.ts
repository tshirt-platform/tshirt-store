import { serverWide } from "@/lib/server-wide"
import { DEFAULTS, type TextKey } from "./catalog"
import { placeholdersIn } from "./define"

/**
 * What the shop wrote in place of our own texts. One set for everyone, as one copy of the store is one shop.
 * On the server `loadSite` replaces it; in the browser `SiteProvider` does, before anything else is drawn.
 */
const kept = serverWide<{ texts: Partial<Record<TextKey, string>> }>("texts", () => ({ texts: {} }))

const isKey = (key: string): key is TextKey => Object.hasOwn(DEFAULTS, key)

/** What can be shown: of a text we have, not empty, and with no placeholder that nobody fills in */
export function usableOverrides(raw: Record<string, unknown>): Partial<Record<TextKey, string>> {
  const usable: Partial<Record<TextKey, string>> = {}
  for (const [key, text] of Object.entries(raw)) {
    if (!isKey(key) || typeof text !== "string" || !text.trim()) continue
    const known = placeholdersIn(DEFAULTS[key])
    if (placeholdersIn(text).every((name) => known.includes(name))) usable[key] = text
  }
  return usable
}

export function setOverrides(texts: Partial<Record<TextKey, string>>): void {
  kept.texts = texts
}

export const overrideOf = (key: TextKey): string | undefined => kept.texts[key]
