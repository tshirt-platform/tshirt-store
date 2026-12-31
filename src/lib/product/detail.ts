import { cache } from "react"
import { medusa } from "@/lib/medusa"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { realPhoto } from "./catalog"
import { inTime } from "./fetch"
import { getRegionId } from "./region"
import { toVariantChoices, VARIANT_FIELDS, type ProductOptions } from "./variants"

export interface RawDetail extends ProductOptions {
  id: string
  title: string
  handle?: string | null
  description?: string | null
  thumbnail?: string | null
  material?: string | null
  images?: { url: string }[] | null
  metadata?: Record<string, unknown> | null
}

const isMissing = (e: unknown): boolean => typeof e === "object" && e !== null && "status" in e && e.status === 404

/** Null only when the shop has no such product. A backend that is away is an error, not a missing page */
export const getProduct = cache(async (id: string): Promise<RawDetail | null> => {
  const fields = `id,title,handle,description,thumbnail,material,metadata,images.url,${VARIANT_FIELDS}`
  try {
    const asked = async () => medusa.store.product.retrieve(id, { region_id: await getRegionId(), fields })
    return (await inTime(asked())).product as unknown as RawDetail
  } catch (e) {
    if (isMissing(e)) return null
    throw e
  }
})

/** The garment as its page starts: nothing chosen but what there is no choice about */
export const garmentOf = (product: RawDetail) =>
  resolveGarment({
    productId: product.id,
    title: product.title,
    handle: product.handle,
    metadata: product.metadata,
    variants: toVariantChoices(product),
  })

/** The shop's own photos. The thumbnail is normally also the first image; each is listed once */
export const photosOf = (product: RawDetail): string[] => [
  ...new Set([product.thumbnail, ...(product.images ?? []).map((i) => i.url)].flatMap((url) => realPhoto(url) ?? [])),
]

/** Lines of a text or a list from the product's metadata, where the shop writes what it wants */
function lines(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [value]
  return list.flatMap((v) => (typeof v === "string" ? v.split(/\r?\n/) : [])).map((s) => s.trim()).filter(Boolean)
}

/** What the shop says about the cloth, and only that: "Material" in the admin, or `material` and `care` in the metadata */
export function clothFacts({ material, metadata }: RawDetail): { material: string[]; care: string[] } {
  const own = lines(material)
  return { material: own.length > 0 ? own : lines(metadata?.material), care: lines(metadata?.care) }
}
