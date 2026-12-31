import { DEFAULT_PRINT_CONFIG_META, toGarmentMeasurements, type ShirtType } from "@tshirt-platform/shared"
import { describe, expect, it, vi } from "vitest"
import { showpiece, toCatalogItem, typesIn, type CatalogItem } from "../catalog"

vi.mock("@/lib/medusa", () => ({ medusa: {} }))

const priced = (...amounts: (number | null)[]) => amounts.map((calculated_amount) => ({ calculated_price: { calculated_amount } }))
const product = { id: "p", title: "Áo", handle: "tshirt-basic", variants: priced(250_000, 199_000, null) }

describe("toCatalogItem", () => {
  it("shows the lowest price and leaves out what has none", () => {
    expect(toCatalogItem(product)?.price).toBe(199_000)
    expect(toCatalogItem({ ...product, variants: priced(null) })).toBeNull()
    expect(toCatalogItem({ ...product, variants: null })).toBeNull()
  })

  it("does not pass a placeholder off as a photo", () => {
    expect(toCatalogItem({ ...product, thumbnail: "https://placehold.co/800" })?.photo).toBeNull()
    expect(toCatalogItem({ ...product, thumbnail: "https://cdn.test/a.jpg" })?.photo).toBe("https://cdn.test/a.jpg")
  })

  it("offers only the colours that are sold", () => {
    const options = [{ title: "Color", values: [{ value: "Đen" }, { value: "trắng" }] }]
    expect(toCatalogItem({ ...product, options })?.colors.map((c) => c.name).sort()).toEqual(["Trắng", "Đen"].sort())
  })
})

describe("typesIn", () => {
  it("names the kinds there are, in the order of the shop, from the product's data before its address", () => {
    const bag = { ...product, handle: "tshirt-basic", metadata: { print_config: { ...DEFAULT_PRINT_CONFIG_META, shirt_type: "tote" } } }
    const catalog = [bag, { ...product, handle: "polo" }, product, product].flatMap((p) => toCatalogItem(p) ?? [])
    expect(typesIn(catalog)).toEqual(["tshirt", "polo", "tote"])
  })
})

describe("showpiece", () => {
  const of = (shirtType: ShirtType) => ({ ...toGarmentMeasurements(DEFAULT_PRINT_CONFIG_META), shirtType })
  const item = (id: string, over: Partial<CatalogItem>) => ({ id, garment: of("tshirt"), mockups: undefined, ...over }) as CatalogItem

  it("prefers a T-shirt with photos of people, and never picks another garment", () => {
    const photos = { front: ["abc"], back: [] }
    expect(showpiece([item("a", {}), item("b", { mockups: photos })])?.id).toBe("b")
    expect(showpiece([item("h", { garment: of("hoodie"), mockups: photos }), item("a", {})])?.id).toBe("a")
    expect(showpiece([item("h", { garment: of("hoodie") })])).toBeNull()
  })
})
