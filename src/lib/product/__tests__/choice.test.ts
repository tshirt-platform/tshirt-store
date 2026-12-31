import { DEFAULT_PRINT_CONFIG_META } from "@tshirt-platform/shared"
import { describe, expect, it } from "vitest"
import { colorProblem, sizeProblem, withColor, withSize } from "@/lib/print/garment"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { closedReason, madeColors, priceOf, recolored } from "../choice"
import { offeredSizes, whyNot, type VariantChoice } from "../variants"

const v = (color: string | null, size: string | null, price: number | null = 100, soldOut = false): VariantChoice => ({ id: `${color}-${size}`, color, size, price, soldOut })
const colorOf = (name: string) => DEFAULT_PRINT_CONFIG_META.colors.find((c) => c.name === name)!
const garment = (variants: VariantChoice[], color?: string) => resolveGarment({ productId: "p", variants, search: color ? { color } : {} })

const shirt = garment([v("Trắng", "S", 200), v("Trắng", "M", 250), v("Đen", "S", 100, true), v("Đen", "M", 300)], "Trắng")

describe("priceOf", () => {
  it("starts from the lowest in this colour that can be bought, then is that of the size", () => {
    expect(priceOf(shirt)).toEqual({ amount: 200, from: true })
    expect(priceOf(withColor(shirt, colorOf("Đen")))).toEqual({ amount: 300, from: false })
    expect(priceOf(withSize(shirt, "M"))).toEqual({ amount: 250, from: false })
    expect(priceOf(garment([v("Trắng", "S", null)]))).toBeNull()
  })
})

describe("what cannot be ordered", () => {
  it("is said for each size and colour", () => {
    const black = withColor(shirt, colorOf("Đen"))
    expect(sizeProblem(black, "S")).toBe("hết hàng")
    expect(sizeProblem(black, "XL")).toBe("không làm")
    expect(colorProblem(withSize(shirt, "S"), colorOf("Đen"))).toBe("Đen: hết hàng")
    expect(colorProblem(shirt, colorOf("Đen"))).toBeNull()
  })

  it("closes the product only when nothing of it is left", () => {
    expect(closedReason(shirt)).toBeNull()
    expect(closedReason(garment([v("Trắng", "S", 100, true)]))).toMatch(/hết hàng/)
    expect(closedReason(garment([v("Trắng", "S", null)]))).toMatch(/chưa có giá/)
    expect(closedReason(garment([v("Màu lạ", "S")]))).toMatch(/Màu/)
    expect(closedReason({ ...shirt, printBroken: true })).not.toBeNull()
  })

  it("lets go of a size the next colour does not have, and says so", () => {
    const { garment: next, note } = recolored(withSize(shirt, "S"), colorOf("Đen"))
    expect(next).toMatchObject({ size: null, variantId: null, color: { name: "Đen" } })
    expect(note).toBe("Màu Đen hết hàng size S. Bạn chọn size khác nhé.")
    expect(recolored(withSize(shirt, "M"), colorOf("Đen"))).toMatchObject({ note: null, garment: { size: "M", variantId: "Đen-M" } })
  })
})

describe("madeColors", () => {
  it("leaves out colours no variant has", () => {
    expect(madeColors(shirt).map((c) => c.name).sort()).toEqual(["Trắng", "Đen"].sort())
    expect(madeColors(garment([v(null, "S")]))).toHaveLength(DEFAULT_PRINT_CONFIG_META.colors.length)
  })
})

describe("offeredSizes", () => {
  const chart = [{ size: "S" }, { size: "M" }]
  it("follows the shop's own chart, with the sizes only a variant has at the end", () => {
    expect(offeredSizes(chart, [v("Đen", "m"), v("Đen", "4XL")], true)).toEqual(["S", "M", "4XL"])
  })
  it("does not pass usual sizes off as this product's", () => {
    expect(offeredSizes(chart, [v("Đen", "M")], false)).toEqual(["M"])
    expect(offeredSizes(chart, [v("Đen", null)], false)).toEqual(["Một cỡ"])
  })
  it("has a reason for each variant that cannot be sold", () => {
    expect([null, v("a", "b", null), v("a", "b", 1, true), v("a", "b")].map(whyNot)).toEqual(["không làm", "chưa có giá", "hết hàng", null])
  })
})
