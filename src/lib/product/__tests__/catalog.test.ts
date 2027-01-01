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

  const made = (color: string, size: string, amount: number, left?: number) =>
    ({
      options: [{ option_id: "c", value: color }, { option_id: "s", value: size }],
      calculated_price: { calculated_amount: amount },
      manage_inventory: left !== undefined,
      inventory_quantity: left,
    }) as object
  const options = [
    { id: "c", title: "Color", values: [{ value: "Đen" }, { value: "trắng" }] },
    { id: "s", title: "Size", values: [{ value: "S" }, { value: "XS" }, { value: "M" }] },
  ]

  it("offers only the colours and sizes a variant comes in, sizes from small to large", () => {
    const metadata = { print_config: DEFAULT_PRINT_CONFIG_META }
    const item = toCatalogItem({ ...product, metadata, options, variants: [made("Đen", "S", 1), made("Đen", "XS", 1)] })
    expect(item).toMatchObject({ colors: [{ name: "Đen" }], sizes: ["XS", "S"] })
  })

  it("claims no colours or sides for a product the shop has not described", () => {
    expect(toCatalogItem(product)).toMatchObject({ colors: [], sides: [] })
  })

  it("goes by what can be ordered, and by the rest only when nothing can", () => {
    expect(toCatalogItem({ ...product, options, variants: [made("Đen", "S", 90, 0), made("Đen", "M", 200)] })).toMatchObject({ price: 200, priceVaries: false })
    expect(toCatalogItem({ ...product, options, variants: [made("Đen", "S", 90, 0)] })).toMatchObject({ price: 90, soldOut: true })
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

  it("takes the one the shop chose while it is for sale, a T-shirt and set up for printing", () => {
    const first = item("a", { sides: ["front"] })
    expect(showpiece([first, item("b", { sides: ["front"] })], "b")?.id).toBe("b")
    expect(showpiece([first], "gone")?.id).toBe("a")
    expect(showpiece([first, item("b", { sides: [] })], "b")?.id).toBe("a")
    expect(showpiece([first, item("h", { sides: ["front"], garment: of("hoodie") })], "h")?.id).toBe("a")
  })
})
