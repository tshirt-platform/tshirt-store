import type { DesignTemplate } from "@/lib/canvas/templates"
import type { OfferedTemplates } from "@/lib/store/templates.store"
import { readTemplates } from "./schema"
import { callForList } from "./upstream"

/** Next's own cache would show the old list once more after it ran out, however long that was ago */
const FRESH_MS = 30_000
/** How long the last list stands in while the backend is away */
const STALE_MS = 10 * 60_000
const MAX_KEPT = 200

const kept = new Map<string, { at: number; templates: DesignTemplate[] }>()

/** Templates for the editor, and whether the backend answered: only then does a missing one mean that it is gone */
export async function offeredTemplates(productId?: string | null): Promise<OfferedTemplates> {
  const key = productId ?? ""
  const last = kept.get(key)
  const age = last ? Date.now() - last.at : Infinity
  if (last && age < FRESH_MS) return { templates: last.templates, current: true }
  try {
    const res = await callForList(productId ? `?product_id=${encodeURIComponent(productId)}` : "")
    if (!res.ok) throw new Error(`The backend answered ${res.status}`)
    const templates = readTemplates(await res.json())
    kept.delete(key)
    if (kept.size >= MAX_KEPT) kept.delete(kept.keys().next().value ?? "")
    kept.set(key, { at: Date.now(), templates })
    return { templates, current: true }
  } catch (e) {
    console.error("[design-templates]", e)
    return { templates: last && age < STALE_MS ? last.templates : [], current: false }
  }
}

/**
 * The ready-made designs the shop offers for a product, in the shop's order; without a product, all of them.
 * Empty when there are none or the backend cannot be reached: a page then leaves that part out.
 */
export const templatesFor = async (productId?: string | null): Promise<DesignTemplate[]> =>
  (await offeredTemplates(productId)).templates
