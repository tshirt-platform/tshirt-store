import { cache } from "react"
import {
  DEFAULT_GARMENT_COLORS,
  DEFAULT_PRINT_CONFIG_META,
  parsePrintConfig,
  printableSides,
  toGarmentMeasurements,
  type GarmentColor,
  type GarmentMeasurements,
  type PrintConfigMeta,
  type ShirtType,
} from "@tshirt-platform/shared"
import { medusa } from "@/lib/medusa"
import { TYPE_LABEL } from "@/lib/print/garment-words"
import { inferShirtType } from "@/lib/print/resolve-garment"
import { getRegionId } from "./region"

/** A product as the shop window shows it */
export interface CatalogItem {
  id: string
  title: string
  description: string | null
  /** What it is and its measurements; its picture is drawn from them */
  garment: GarmentMeasurements & { shirtType: ShirtType }
  /** Its own photo, when it has one */
  photo: string | null
  /** Lowest price of a variant that can be bought */
  price: number
  colors: GarmentColor[]
  mockups: PrintConfigMeta["mockups"]
}

interface RawProduct {
  id: string
  title: string
  handle?: string | null
  description?: string | null
  thumbnail?: string | null
  metadata?: Record<string, unknown> | null
  options?: { title: string; values?: { value: string }[] | null }[] | null
  variants?: { calculated_price?: { calculated_amount?: number | null } | null }[] | null
}

/** Seed products carry a grey placeholder instead of a photo */
export const realPhoto = (url: string | null | undefined): string | null =>
  url && !url.includes("placehold.co") ? url : null

/** Null for a product without a price: it cannot be sold, so it stays out of the window */
export function toCatalogItem(product: RawProduct): CatalogItem | null {
  const prices = (product.variants ?? [])
    .map((v) => v.calculated_price?.calculated_amount)
    .filter((n): n is number => typeof n === "number")
  if (prices.length === 0) return null

  const config = parsePrintConfig(product.metadata?.print_config)
  const known = config?.colors ?? DEFAULT_GARMENT_COLORS
  const sold = product.options?.find((o) => o.title.toLowerCase() === "color")?.values?.map((v) => v.value.toLowerCase())
  return {
    id: product.id,
    title: product.title,
    description: product.description ?? null,
    garment: {
      ...toGarmentMeasurements(config ?? DEFAULT_PRINT_CONFIG_META),
      shirtType: config?.shirt_type ?? inferShirtType(product.handle),
    },
    photo: realPhoto(product.thumbnail),
    price: Math.min(...prices),
    colors: sold ? known.filter((c) => sold.includes(c.name.toLowerCase())) : known,
    mockups: config?.mockups,
  }
}

/** Everything for sale, cheapest first. Asked for once per page, however many parts of it want to know */
export const getCatalog = cache(async (): Promise<CatalogItem[]> => {
  const query: Record<string, unknown> = {
    limit: 100,
    region_id: await getRegionId(),
    fields: "id,title,handle,description,thumbnail,metadata,options.title,options.values.value,+variants.calculated_price",
  }
  const { products } = await medusa.store.product.list(query)
  return (products as RawProduct[]).flatMap((p) => toCatalogItem(p) ?? []).sort((a, b) => a.price - b.price)
})

/** The kinds of products in it, in the order the shop shows them */
export const typesIn = (catalog: CatalogItem[]): ShirtType[] =>
  (Object.keys(TYPE_LABEL) as ShirtType[]).filter((type) => catalog.some((p) => p.garment.shirtType === type))

/** The shirt the home page tries words on: one with photos of people, else any T-shirt printed on the chest */
export function showpiece(catalog: CatalogItem[]): CatalogItem | null {
  const shirts = catalog.filter((p) => p.garment.shirtType === "tshirt" && printableSides(p.garment).includes("front"))
  return shirts.find((p) => (p.mockups?.front?.length ?? 0) > 0) ?? shirts[0] ?? null
}
