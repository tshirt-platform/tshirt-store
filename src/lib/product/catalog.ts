import { cache } from "react"
import { printableSides, toGarmentMeasurements, type DesignSide, type GarmentColor, type GarmentMeasurements, type PrintConfigMeta, type ShirtType } from "@tshirt-platform/shared"
import { sizesOf } from "@/lib/print/garment"
import { TYPE_LABEL } from "@/lib/print/garment-words"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { madeColors, pricedVariants } from "./choice"
import { allProducts, inTime } from "./fetch"
import { getRegionId } from "./region"
import { remembered } from "./remember"
import { madeSizes } from "./sizes"
import { toVariantChoices, VARIANT_FIELDS, whyNot, type ProductOptions, type VariantChoice } from "./variants"

/** What a card in the shop window shows */
export interface CardProduct {
  id: string
  title: string
  /** What it is and its measurements; its picture is drawn from them */
  garment: GarmentMeasurements & { shirtType: ShirtType }
  /** Its own photo, when it has one */
  photo: string | null
  /** Lowest price of a variant that can be ordered */
  price: number
  /** Some variants cost more */
  priceVaries: boolean
  colors: GarmentColor[]
  sizes: string[]
  sides: DesignSide[]
  soldOut: boolean
}

/** A product with everything needed to find it */
export interface CatalogItem extends CardProduct {
  description: string | null
  createdAt: number
  mockups: PrintConfigMeta["mockups"]
  offers: VariantChoice[]
}

interface RawProduct {
  id: string
  title: string
  handle?: string | null
  description?: string | null
  thumbnail?: string | null
  created_at?: string | Date | null
  metadata?: Record<string, unknown> | null
  options?: { id?: string; title?: string | null; values?: { value: string }[] | null }[] | null
  variants?: { id?: string; calculated_price?: { calculated_amount?: number | null } | null }[] | null
}

/** Seed products carry a grey placeholder instead of a photo */
export const realPhoto = (url: string | null | undefined): string | null =>
  url && !url.includes("placehold.co") ? url : null

/** Null for a product without a price: it cannot be sold, so it stays out of the window */
export function toCatalogItem(product: RawProduct): CatalogItem | null {
  const variants = toVariantChoices(product as ProductOptions)
  const offers = variants.filter((v) => v.price !== null)
  const prices = pricedVariants(offers).flatMap((v) => v.price ?? [])
  if (prices.length === 0) return null

  // The same reading of the product as its own page and the editor
  const garment = resolveGarment({ productId: product.id, title: product.title, handle: product.handle, metadata: product.metadata, variants })
  return {
    id: product.id,
    title: product.title,
    description: product.description ?? null,
    createdAt: product.created_at ? new Date(product.created_at).getTime() : 0,
    garment: { ...toGarmentMeasurements(garment.config), shirtType: garment.shirtType },
    photo: realPhoto(product.thumbnail),
    price: Math.min(...prices),
    priceVaries: Math.max(...prices) > Math.min(...prices),
    colors: madeColors(garment),
    sizes: madeSizes(sizesOf(garment), variants),
    // Where a product without a print setup is printed is not known, only where a design is tried
    sides: garment.usesDefaultConfig ? [] : printableSides(garment.config),
    soldOut: offers.every((v) => whyNot(v) !== null),
    mockups: garment.config.mockups,
    offers,
  }
}

/** Only what a card needs travels to the browser: a hundred variants each would be most of the page */
export function cardOf({ id, title, garment, photo, price, priceVaries, colors, sizes, sides, soldOut }: CatalogItem): CardProduct {
  return { id, title, garment, photo, price, priceVaries, colors, sizes, sides, soldOut }
}

const fetchCatalog = (): Promise<CatalogItem[]> =>
  // One limit for all of it: the region, then the list
  inTime(
    (async () => {
      const fields = `id,title,handle,description,thumbnail,created_at,metadata,options.values.value,${VARIANT_FIELDS}`
      const products = await allProducts<RawProduct>({ region_id: await getRegionId(), fields })
      return products.flatMap((p) => toCatalogItem(p) ?? []).sort((a, b) => a.price - b.price)
    })()
  )

const recent = remembered(fetchCatalog, 60_000)

/** Everything for sale, cheapest first. Asked for once per page, however many parts of it want to know */
export const getCatalog = cache(async (): Promise<CatalogItem[]> => {
  const catalog = await fetchCatalog()
  recent.keep(catalog)
  return catalog
})

/** The same, up to a minute old: for pages that only show a few of them beside something else */
export const recentCatalog = (): Promise<CatalogItem[]> => recent.get()

/** The kinds of products in it, in the order the shop shows them */
export const typesIn = (catalog: CatalogItem[]): ShirtType[] =>
  (Object.keys(TYPE_LABEL) as ShirtType[]).filter((type) => catalog.some((p) => p.garment.shirtType === type))

/**
 * The shirt the home page tries words on: the one the shop chose, as long as it is for sale and set up for printing.
 * Else one with photos of people, else any T-shirt printed on the chest.
 */
export function showpiece(catalog: CatalogItem[], chosen: string | null = null): CatalogItem | null {
  const shirts = catalog.filter((p) => p.garment.shirtType === "tshirt" && printableSides(p.garment).includes("front"))
  // `sides` is empty for a product without a print setup
  const own = shirts.find((p) => p.id === chosen && p.sides.includes("front"))
  return own ?? shirts.find((p) => (p.mockups?.front?.length ?? 0) > 0) ?? shirts[0] ?? null
}

/** A few products that show how much there is to choose from: one of each kind before a second of any */
export function mixed(catalog: CatalogItem[], count: number): CatalogItem[] {
  const seen = new Map<ShirtType, number>()
  const turn = (p: CatalogItem) => {
    const n = seen.get(p.garment.shirtType) ?? 0
    seen.set(p.garment.shirtType, n + 1)
    return n
  }
  const order = typesIn(catalog)
  const place = (p: CatalogItem) => order.indexOf(p.garment.shirtType)
  return catalog
    .filter((p) => !p.soldOut)
    .map((p) => ({ p, turn: turn(p) }))
    .sort((a, b) => a.turn - b.turn || place(a.p) - place(b.p))
    .slice(0, count)
    .map(({ p }) => p)
}

/** What else to look at beside this product: the same kind first */
export function relatedTo(id: string, type: ShirtType, catalog: CatalogItem[], count: number): CatalogItem[] {
  const others = catalog.filter((p) => p.id !== id && !p.soldOut)
  const same = others.filter((p) => p.garment.shirtType === type)
  return [...same, ...mixed(others.filter((p) => p.garment.shirtType !== type), count)].slice(0, count)
}
