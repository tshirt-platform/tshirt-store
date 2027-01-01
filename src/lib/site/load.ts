import { serverWide } from "@/lib/server-wide"
import { setOverrides, usableOverrides } from "@/lib/texts/overrides"
import { DEFAULT_SITE } from "./defaults"
import { setDesignSettings } from "./design"
import { readPage, readSite } from "./schema"
import { setMaxQuantity } from "./selling"
import type { ContentPage, Site } from "./types"
import { callForContent } from "./upstream"

/** Next's own cache would show the old answer once more after it ran out, however long that was ago */
const FRESH_MS = 30_000
/** How long the last answer stands in while the backend is away */
const STALE_MS = 10 * 60_000
/** Every page asks for this, so a backend that is away is not asked again by each of them */
const PAUSE_MS = 5_000
const MAX_PAGES = 200

interface Kept {
  last: { at: number; site: Site } | null
  failedAt: number
  asking: Promise<Site> | null
}

// The texts in use are kept for the whole process too; the two have to change together
const kept = serverWide<Kept>("site", () => ({ last: null, failedAt: -Infinity, asking: null }))

/** What code outside of components asks for as well */
function apply({ texts, selling, design }: Site): void {
  setOverrides(usableOverrides(texts))
  setDesignSettings(design)
  setMaxQuantity(selling.maxQuantity)
}

async function ask(): Promise<Site> {
  try {
    const res = await callForContent("/site")
    if (!res.ok) throw new Error(`The backend answered ${res.status}`)
    const site = readSite(await res.json())
    kept.last = { at: Date.now(), site }
    apply(site)
    return site
  } catch (e) {
    console.error("[site]", e)
    kept.failedAt = Date.now()
    return standIn()
  } finally {
    kept.asking = null
  }
}

/** The last answer for a while, then what is true of any shop */
function standIn(): Site {
  if (kept.last && Date.now() - kept.last.at < STALE_MS) return kept.last.site
  if (kept.last) apply(DEFAULT_SITE)
  kept.last = null
  return DEFAULT_SITE
}

/** The shop's brand, menus, home page and texts, at most half a minute old. Never fails. Pages use `getSite` */
export async function loadSite(): Promise<Site> {
  const now = Date.now()
  if (kept.last && now - kept.last.at < FRESH_MS) return kept.last.site
  if (now - kept.failedAt < PAUSE_MS) return standIn()
  return (kept.asking ??= ask())
}

const pages = new Map<string, { at: number; page: ContentPage | null }>()

/** A page the shop wrote; null when there is none of this name. Fails when the backend is away and it was not seen lately */
export async function loadPage(slug: string): Promise<ContentPage | null> {
  const last = pages.get(slug)
  const age = last ? Date.now() - last.at : Infinity
  if (last && age < FRESH_MS) return last.page
  try {
    const res = await callForContent(`/pages/${encodeURIComponent(slug)}`)
    if (!res.ok && res.status !== 404) throw new Error(`The backend answered ${res.status}`)
    const page = res.ok ? readPage(await res.json()) : null
    pages.delete(slug)
    if (pages.size >= MAX_PAGES) pages.delete(pages.keys().next().value ?? "")
    pages.set(slug, { at: Date.now(), page })
    return page
  } catch (e) {
    if (last && age < STALE_MS) return last.page
    throw e
  }
}
