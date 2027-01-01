import type { MetadataRoute } from "next"
import { allProducts, inTime } from "@/lib/product/fetch"
import { remembered } from "@/lib/product/remember"
import { absoluteUrl } from "@/lib/seo"
import { loadSite } from "@/lib/site/load"

// Not built ahead: a build or a refresh without the backend would leave a list without products standing for an hour
export const dynamic = "force-dynamic"

interface Listed {
  id: string
  updated_at?: string | null
}

const fresh = remembered(() => inTime(allProducts<Listed>({ fields: "id,updated_at" })), 3_600_000)
let last: Listed[] | null = null

async function products(): Promise<Listed[]> {
  try {
    last = await fresh.get()
  } catch (e) {
    if (!last) throw e
  }
  return last
}

/** With the backend away, the last list it gave. With none, this fails: a crawler keeps what it has and comes back */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [listed, { pages }] = await Promise.all([products(), loadSite()])
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/products"), changeFrequency: "daily", priority: 0.9 },
    ...listed.map((p) => ({
      url: absoluteUrl(`/products/${p.id}`),
      lastModified: p.updated_at ? new Date(p.updated_at) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...pages.map((p) => ({ url: absoluteUrl(`/trang/${p.slug}`), changeFrequency: "monthly" as const, priority: 0.4 })),
  ]
}
