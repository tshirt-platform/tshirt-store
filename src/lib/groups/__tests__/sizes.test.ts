import { afterEach, describe, expect, it } from "vitest"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { DEFAULT_SELLING, setSelling } from "@/lib/site/selling"
import { orderedCount, orderPrice, piecesOf, sizesGroup } from "../sizes"

const print_config = {
  shirt_type: "tshirt", neck_drop_front_cm: 8, neck_drop_back_cm: 2,
  size_chart: ["S", "M", "L"].map((size) => ({ size, shoulder: 42, chest: 96, length: 68 })),
  colors: [
    { name: "Đen", hex: "#101010", is_dark: true, needs_underbase: true },
    { name: "Trắng", hex: "#FFFFFF", is_dark: false, needs_underbase: false },
  ],
}
const variants = ["S", "M", "L"].map((size) => ({ id: `w${size}`, color: "Trắng", size, price: size === "L" ? 120_000 : 100_000 }))
const shirt = resolveGarment({ productId: "p", metadata: { print_config }, variants, search: { color: "Trắng", size: "M", qty: "2" } })

afterEach(() => setSelling(DEFAULT_SELLING))

describe("what is ordered", () => {
  it("is one size, or those with a number", () => {
    expect(piecesOf(shirt)).toEqual([{ size: "M", variantId: "wM", quantity: 2, price: 100_000 }])
    const several = { ...shirt, counts: { L: 1, S: 3, M: 0, XXL: 5 } }
    expect(piecesOf(several).map((p) => [p.size, p.quantity])).toEqual([["S", 3], ["L", 1]])
    expect(orderedCount(several)).toBe(4)
  })

  it("leaves out sizes that are not made in the colour", () => {
    expect(piecesOf({ ...shirt, color: { ...shirt.color, name: "Đen" }, counts: { S: 3 } })).toEqual([])
  })

  it("costs more with a second side, per piece", () => {
    setSelling({ ...DEFAULT_SELLING, secondSideFee: 80_000 })
    expect(orderPrice(shirt, 1)).toEqual({ total: 200_000, count: 2, each: 100_000, secondSide: 0, name: 0 })
    expect(orderPrice(shirt, 2)).toEqual({ total: 360_000, count: 2, each: 180_000, secondSide: 80_000, name: 0 })
    expect(orderPrice(shirt, 1, true)).toMatchObject({ total: 220_000, name: 10_000 })
    expect(orderPrice({ ...shirt, counts: { S: 1, L: 1 } }, 1)).toMatchObject({ total: 220_000, each: null })
    expect(orderPrice({ ...shirt, counts: {} }, 1)).toBeNull()
  })

  it("becomes one line per size with the same files", () => {
    const items = sizesGroup("g", { ...shirt, counts: { S: 3, L: 1 } }, [{ side: "front", pngUrl: "p", jsonUrl: "j", previewUrl: "v" }])
    expect(items.map((i) => [i.variant_id, i.quantity])).toEqual([["wS", 3], ["wL", 1]])
    expect(items[1].metadata).toMatchObject({
      garment: { size: "L", color_name: "Trắng" }, designs: [{ png_url: "p" }], group: { id: "g", kind: "sizes", no: 2 },
    })
  })
})
