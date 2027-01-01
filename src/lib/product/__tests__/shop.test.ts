import { describe, expect, it, vi } from "vitest"
import { mixed, relatedTo, toCatalogItem, type CatalogItem } from "../catalog"
import { browse, facetsOf, priceBands } from "../shop"
import { filterCount, hrefOf, readQuery, samePrice, toggled } from "../shop-query"

vi.mock("@/lib/medusa", () => ({ medusa: {} }))

interface Made {
  color: string
  size: string
  price?: number | null
  left?: number
}

function product(id: string, title: string, handle: string, made: Made[], created = "2026-01-01"): CatalogItem {
  const item = toCatalogItem({
    id,
    title,
    handle,
    created_at: created,
    options: [
      { id: "c", title: "Color", values: made.map((m) => ({ value: m.color })) },
      { id: "s", title: "Size", values: made.map((m) => ({ value: m.size })) },
    ],
    variants: made.map((m, i) => ({
      id: `${id}-${i}`,
      options: [{ option_id: "c", value: m.color }, { option_id: "s", value: m.size }],
      calculated_price: { calculated_amount: m.price === undefined ? 100_000 : m.price },
      manage_inventory: m.left !== undefined,
      inventory_quantity: m.left,
    })) as { id: string }[],
  })
  if (!item) throw new Error("not for sale")
  return item
}

const tee = product("tee", "Áo thun cổ tròn", "tshirt-basic", [
  { color: "Đỏ", size: "S", price: 150_000 },
  { color: "Trắng", size: "M", price: 250_000 },
])
const polo = product("polo", "Polo công ty", "polo", [{ color: "Đen", size: "M", price: 300_000 }], "2026-03-01")
const gone = product("gone", "Áo hết hàng", "tshirt-basic", [{ color: "Đỏ", size: "M", price: 90_000, left: 0 }], "2026-02-01")
const catalog = [gone, tee, polo]
const PER_PAGE = 12
const ids = (search: Record<string, string | string[]>) => browse(catalog, readQuery(search), PER_PAGE).items.map((p) => p.id)

describe("the address of the shop", () => {
  it("brings back everything that was asked for", () => {
    const query = readQuery({ q: "áo & quần", type: ["polo", "tshirt"], color: "Xanh lá", size: "XL", price: "100000-200000", sort: "new", page: "3" })
    const url = new URL(hrefOf(query), "http://x")
    expect(readQuery(Object.fromEntries([...url.searchParams.keys()].map((k) => [k, url.searchParams.getAll(k)])))).toEqual(query)
    expect(filterCount(query)).toBe(6)
    expect(hrefOf(readQuery({}))).toBe("/products")
  })

  it("leaves out what makes no sense", () => {
    const query = readQuery({ type: ["toString", "polo"], price: ["5-1", "a-b", "1-2"], sort: "constructor", page: "-4" })
    expect(query).toMatchObject({ types: ["polo"], prices: [{ from: 1, to: 2 }], sort: "price", page: 1 })
    expect(readQuery({ page: "abc" }).page).toBe(1)
  })

  it("turns a choice on and off", () => {
    expect(toggled(["a"], "b")).toEqual(["a", "b"])
    expect(toggled([{ from: 1, to: 2 }], { from: 1, to: 2 }, samePrice)).toEqual([])
  })
})

describe("browse", () => {
  it("finds a product by words without accents, by its kind and by its colour", () => {
    expect(ids({ q: "ao co tron" })).toEqual(["tee"])
    expect(ids({ q: "POLO đen" })).toEqual(["polo"])
    expect(ids({ q: "giày" })).toEqual([])
  })

  it("wants one shirt that is all of it at once, and in stock", () => {
    expect(ids({ color: "Đỏ" })).toEqual(["tee"])
    expect(ids({ color: "Đỏ", size: "M" })).toEqual([])
    expect(ids({ color: "Đỏ", price: "200000-300000" })).toEqual([])
    expect(ids({ color: "Trắng", price: "200000-300000" })).toEqual(["tee"])
  })

  it("keeps what is sold out at the end of every order", () => {
    expect(ids({})).toEqual(["tee", "polo", "gone"])
    expect(ids({ sort: "-price" })).toEqual(["polo", "tee", "gone"])
    expect(ids({ sort: "new" })).toEqual(["polo", "tee", "gone"])
  })

  it("goes to the last page when asked for one beyond it", () => {
    const many = Array.from({ length: PER_PAGE + 1 }, (_, i) => ({ ...tee, id: `t${i}` }))
    expect(browse(many, readQuery({ page: "99" }), PER_PAGE)).toMatchObject({ page: 2, pages: 2, total: PER_PAGE + 1, items: [{ id: `t${PER_PAGE}` }] })
    expect(browse([], readQuery({}), PER_PAGE)).toMatchObject({ page: 1, pages: 1, total: 0 })
  })
})

describe("facetsOf", () => {
  it("counts what each choice would leave", () => {
    const { types, colors } = facetsOf(catalog, readQuery({ color: "Đỏ" }))
    expect(types).toEqual([{ value: "tshirt", count: 1 }, { value: "polo", count: 0 }])
    expect(Object.fromEntries(colors.map((c) => [c.value, c.count]))).toEqual({ "Đỏ": 1, "Trắng": 1, "Đen": 1 })
  })

  it("shows no filter that every product passes", () => {
    const { types, sizes, prices } = facetsOf([polo, { ...polo, id: "2" }], readQuery({}))
    expect([types, sizes, prices]).toEqual([[], [], []])
  })
})

describe("priceBands", () => {
  it("splits what there is into a few round ranges and skips the empty ones", () => {
    expect(priceBands([99_000, 150_000, 420_000])).toEqual([
      { from: 0, to: 100_000 },
      { from: 100_000, to: 200_000 },
      { from: 400_000, to: 500_000 },
    ])
    expect(priceBands([150_000])).toEqual([])
    expect(priceBands([])).toEqual([])
  })
})

describe("what to show beside", () => {
  it("takes one of each kind before a second of any, and nothing that is sold out", () => {
    const second = { ...tee, id: "tee2" }
    expect(mixed([gone, tee, second, polo], 3).map((p) => p.id)).toEqual(["tee", "polo", "tee2"])
    expect(relatedTo("tee", "tshirt", [gone, tee, polo, second], 4).map((p) => p.id)).toEqual(["tee2", "polo"])
  })
})
