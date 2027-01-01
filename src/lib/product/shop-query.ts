import type { ShirtType } from "@tshirt-platform/shared"
import { TYPE_LABEL } from "@/lib/print/garment-words"
import { lazyTexts } from "@/lib/texts"

export const SORTS = lazyTexts({ price: "shop.sort.cheap", "-price": "shop.sort.dear", new: "shop.sort.new", name: "shop.sort.name" })
export type Sort = keyof typeof SORTS

/** What the customer asked the shop for. It lives in the address, so Back and a shared link bring it back */
export interface ShopQuery {
  q: string
  types: ShirtType[]
  colors: string[]
  sizes: string[]
  /** From this much, up to but not including that much */
  prices: { from: number; to: number }[]
  sort: Sort
  page: number
}

export type SearchParams = Record<string, string | string[] | undefined>

const LONGEST = 80
/** Nobody picks more of one kind, and an address can be written to hold thousands */
const MOST = 20
const list = (v: string | string[] | undefined): string[] =>
  [...new Set((Array.isArray(v) ? v : [v ?? ""]).slice(0, 10 * MOST).map((s) => s.trim().slice(0, LONGEST)).filter(Boolean))].slice(0, MOST)
const isType = (v: string): v is ShirtType => Object.hasOwn(TYPE_LABEL, v)
const isSort = (v: string): v is Sort => Object.hasOwn(SORTS, v)

function parseRange(raw: string): ShopQuery["prices"] {
  const match = /^(\d{1,12})-(\d{1,12})$/.exec(raw)
  if (!match) return []
  const [from, to] = [Number(match[1]), Number(match[2])]
  return from < to ? [{ from, to }] : []
}

/** Anything can stand in an address; what makes no sense is left out */
export function readQuery(search: SearchParams): ShopQuery {
  const [sort = ""] = list(search.sort)
  return {
    q: list(search.q)[0] ?? "",
    types: list(search.type).filter(isType),
    colors: list(search.color),
    sizes: list(search.size),
    prices: list(search.price).flatMap(parseRange),
    sort: isSort(sort) ? sort : "price",
    page: Math.max(1, Math.min(9999, parseInt(list(search.page)[0] ?? "1", 10) || 1)),
  }
}

export function hrefOf({ q, types, colors, sizes, prices, sort, page }: ShopQuery): string {
  const params = new URLSearchParams([
    ...(q ? [["q", q]] : []),
    ...types.map((t) => ["type", t]),
    ...colors.map((c) => ["color", c]),
    ...sizes.map((s) => ["size", s]),
    ...prices.map((p) => ["price", `${p.from}-${p.to}`]),
    ...(sort === "price" ? [] : [["sort", sort]]),
    ...(page > 1 ? [["page", String(page)]] : []),
  ])
  const text = params.toString()
  return text ? `/products?${text}` : "/products"
}

/** Everything the shop has, in the order that was chosen */
export const withoutFilters = (query: ShopQuery): ShopQuery => ({ ...query, q: "", types: [], colors: [], sizes: [], prices: [], page: 1 })

export const filterCount = ({ q, types, colors, sizes, prices }: ShopQuery): number =>
  (q ? 1 : 0) + types.length + colors.length + sizes.length + prices.length

/** The list with this in it, or without it when it was there */
export const toggled = <T>(items: T[], item: T, same: (a: T, b: T) => boolean = (a, b) => a === b): T[] =>
  items.some((i) => same(i, item)) ? items.filter((i) => !same(i, item)) : [...items, item]

export const samePrice = (a: ShopQuery["prices"][number], b: ShopQuery["prices"][number]) => a.from === b.from && a.to === b.to
