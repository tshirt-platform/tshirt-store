import type { ShirtType } from "@tshirt-platform/shared"
import { TYPE_LABEL } from "@/lib/print/garment-words"
import type { CatalogItem } from "./catalog"
import { pricedVariants } from "./choice"
import { searchFor, wordsOf } from "./search-words"
import type { ShopQuery } from "./shop-query"
import { bySize } from "./sizes"
import { normalize, whyNot } from "./variants"

export const PER_PAGE = 12

export interface Choice<T> {
  value: T
  /** Products it would leave, together with everything else that is chosen */
  count: number
}

/** The filters worth showing: an empty list is one that would change nothing */
export interface Facets {
  types: Choice<ShirtType>[]
  colors: (Choice<string> & { hex: string })[]
  sizes: Choice<string>[]
  prices: Choice<ShopQuery["prices"][number]>[]
}

interface Indexed {
  words: string[]
  colors: Set<string>
  sizes: Set<string>
  offers: { color: string | null; size: string | null; price: number; open: boolean }[]
}

/** Names compared a thousand times per page are put in one form only once per product */
const indexed = new WeakMap<CatalogItem, Indexed>()
function indexOf(p: CatalogItem): Indexed {
  const known = indexed.get(p)
  if (known) return known
  const names = [p.title, TYPE_LABEL[p.garment.shirtType], p.description ?? "", ...p.colors.map((c) => c.name), ...p.sizes]
  const made: Indexed = {
    words: wordsOf(names.join(" ")),
    colors: new Set(p.colors.map((c) => normalize(c.name))),
    sizes: new Set(p.sizes.map(normalize)),
    offers: p.offers.flatMap((o) =>
      o.price === null ? [] : [{ color: o.color && normalize(o.color), size: o.size && normalize(o.size), price: o.price, open: whyNot(o) === null }]
    ),
  }
  indexed.set(p, made)
  return made
}

/** There has to be one shirt that is all of it at once: this colour, in this size, at this price, and in stock */
function matcher({ q, types, colors, sizes, prices }: ShopQuery): (p: CatalogItem) => boolean {
  const [wantedColors, wantedSizes] = [colors.map(normalize), sizes.map(normalize)]
  const said = searchFor(q)
  const picky = colors.length > 0 || sizes.length > 0
  const isOne = (wanted: string[], value: string | null, all: Set<string>) =>
    wanted.length === 0 || (value === null ? wanted.some((w) => all.has(w)) : wanted.includes(value))
  return (p) => {
    if (types.length > 0 && !types.includes(p.garment.shirtType)) return false
    const its = indexOf(p)
    if (q && !said(its.words)) return false
    if (!picky && prices.length === 0) return true
    return its.offers.some(
      (o) =>
        // By price alone, a product that is sold out is still found at the price on its card
        (o.open || (p.soldOut && !picky)) &&
        isOne(wantedColors, o.color, its.colors) &&
        isOne(wantedSizes, o.size, its.sizes) &&
        (prices.length === 0 || prices.some((r) => o.price >= r.from && o.price < r.to))
    )
  }
}

const ORDER: Record<ShopQuery["sort"], (a: CatalogItem, b: CatalogItem) => number> = {
  price: (a, b) => a.price - b.price,
  "-price": (a, b) => b.price - a.price,
  new: (a, b) => b.createdAt - a.createdAt,
  name: (a, b) => a.title.localeCompare(b.title, "vi", { numeric: true }),
}

/** One page of what was asked for. What is sold out comes last, whatever the order */
export function browse(catalog: CatalogItem[], query: ShopQuery) {
  const found = catalog
    .filter(matcher(query))
    .sort((a, b) => Number(a.soldOut) - Number(b.soldOut) || ORDER[query.sort](a, b))
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE))
  const page = Math.min(query.page, pages)
  return { items: found.slice((page - 1) * PER_PAGE, page * PER_PAGE), total: found.length, page, pages }
}

const STEPS = [10_000, 20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000, 5_000_000]
const MOST_BANDS = 5

/** Round price ranges that split what there is; none when everything costs about the same */
export function priceBands(prices: number[]): ShopQuery["prices"] {
  if (prices.length === 0) return []
  const [low, high] = [Math.min(...prices), Math.max(...prices)]
  const count = (step: number) => Math.floor(high / step) - Math.floor(low / step) + 1
  const step = STEPS.find((s) => count(s) <= MOST_BANDS) ?? STEPS[STEPS.length - 1]
  const first = Math.floor(low / step)
  const bands = Array.from({ length: Math.min(count(step), 50) }, (_, i) => ({ from: (first + i) * step, to: (first + i + 1) * step }))
  const filled = bands.filter((b) => prices.some((p) => p >= b.from && p < b.to))
  return filled.length > 1 ? filled : []
}

/** Names once each, however they are written, those of the most products first */
function common(names: string[][]): string[] {
  const seen = new Map<string, { name: string; count: number }>()
  for (const name of names.flat()) {
    const known = seen.get(normalize(name))
    if (known) known.count++
    else seen.set(normalize(name), { name: name.trim(), count: 1 })
  }
  return [...seen.values()].sort((a, b) => b.count - a.count).map((s) => s.name)
}

const pricesOf = (p: CatalogItem) => pricedVariants(p.offers).flatMap((o) => o.price ?? [])

export function facetsOf(catalog: CatalogItem[], query: ShopQuery): Facets {
  const left = (change: Partial<ShopQuery>) => catalog.filter(matcher({ ...query, ...change })).length
  /** One choice, or choices that every product meets, are no choice */
  const useful = <T>(values: T[], fits: (p: CatalogItem, value: T) => boolean): T[] =>
    values.length > 1 && values.some((v) => !catalog.every((p) => fits(p, v))) ? values : []

  const types = (Object.keys(TYPE_LABEL) as ShirtType[]).filter((t) => catalog.some((p) => p.garment.shirtType === t))
  const palette = catalog.flatMap((p) => p.colors)
  const hexOf = (name: string) => palette.find((c) => normalize(c.name) === normalize(name))?.hex ?? "#ffffff"
  const colors = common(catalog.map((p) => p.colors.map((c) => c.name)))
  const sizes = common(catalog.map((p) => p.sizes)).sort(bySize)
  const bands = priceBands(catalog.flatMap(pricesOf))
  return {
    types: useful(types, (p, t) => p.garment.shirtType === t).map((value) => ({ value, count: left({ types: [value] }) })),
    // Even where every shirt comes in every colour, choosing one dyes the whole shop window
    colors: colors.length > 1 ? colors.map((value) => ({ value, hex: hexOf(value), count: left({ colors: [value] }) })) : [],
    sizes: useful(sizes, (p, s) => indexOf(p).sizes.has(normalize(s))).map((value) => ({ value, count: left({ sizes: [value] }) })),
    prices: useful(bands, (p, b) => pricesOf(p).some((n) => n >= b.from && n < b.to)).map((value) => ({ value, count: left({ prices: [value] }) })),
  }
}
