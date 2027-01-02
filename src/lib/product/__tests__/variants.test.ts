import { describe, expect, it } from "vitest"
import { colorProblem, isColorAvailable, isSizeAvailable, unitPrice, withColor, withSize } from "@/lib/print/garment"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { useDesignStore } from "@/lib/store/design.store"
import { findVariant, toVariantChoices } from "../variants"

const variant = (id: string, color: string, size: string) => ({
  id,
  options: [
    { option_id: "o_size", value: size },
    { option_id: "o_color", value: color },
  ],
})
const product = {
  options: [
    { id: "o_color", title: "Color" },
    { id: "o_size", title: "Size" },
  ],
  variants: [variant("white_m", "Trắng", "M"), variant("black_m", "Đen", "M"), variant("white_l", "Trắng", "L")],
}
const variants = toVariantChoices(product)
const open = (search: Record<string, string>) => resolveGarment({ productId: "p", variants, search })
const colorOf = (name: string) => {
  const color = open({}).config.colors.find((c) => c.name === name)
  if (!color) throw new Error(`no colour ${name}`)
  return color
}

describe("toVariantChoices", () => {
  it("reads colour and size by option title", () => {
    expect(variants[1]).toEqual({ id: "black_m", color: "Đen", size: "M", price: null })
  })

  it.each([["Màu", "Kích thước"], ["màu sắc", "Cỡ"], ["Màu".normalize("NFD"), "kích cỡ"], ["Colour", "Sizes"]])("knows the options as %s and %s", (color, size) => {
    const named = { ...product, options: [{ id: "o_color", title: color }, { id: "o_size", title: size }] }
    expect(toVariantChoices(named)).toEqual(variants)
  })

  it("copes with missing data", () => {
    expect(toVariantChoices({})).toEqual([])
    expect(toVariantChoices({ variants: [{ id: "v" }] })).toEqual([{ id: "v", color: null, size: null, price: null }])
  })
})

describe("findVariant", () => {
  it("ignores case and surrounding space, and returns null for a combination that is not sold", () => {
    expect(findVariant(variants, " đen ", "m")?.id).toBe("black_m")
    expect(findVariant(variants, "Trắng".normalize("NFD"), "M")?.id).toBe("white_m")
    expect(findVariant(variants, "Đen", "L")).toBeNull()
  })

  it("never matches a variant that came without its option values", () => {
    const bare = toVariantChoices({ ...product, variants: [{ id: "v", options: [{ value: "Đen" }, { value: "M" }] }] })
    expect(findVariant(bare, "Đen", "M")).toBeNull()
  })

  it("does not ask for an option the product does not have", () => {
    expect(findVariant([{ id: "v", price: null, color: null, size: "M" }], "Đen", "M")?.id).toBe("v")
  })
})

describe("garment variant", () => {
  it("follows the colour on screen, not the one in the URL", () => {
    expect(open({ color: "Đen", size: "M", variantId: "white_m" }).variantId).toBe("black_m")
  })

  it("keeps the URL's variant and colour when the product could not be loaded", () => {
    const garment = resolveGarment({ productId: "p", search: { color: "Đen", size: "M", variantId: "v9" } })
    expect(garment.variantId).toBe("v9")
    expect(isColorAvailable(garment, colorOf("Đen"))).toBe(true)
    expect(isColorAvailable(garment, colorOf("Trắng"))).toBe(false)
  })

  it("knows which colours are not sold in the chosen size", () => {
    const garment = open({ color: "Trắng", size: "L", variantId: "white_l" })
    expect(isColorAvailable(garment, colorOf("Đen"))).toBe(false)
    expect(withColor(garment, colorOf("Đen")).variantId).toBeNull()
  })

  it("changes with the colour picked in the editor", () => {
    useDesignStore.getState().setGarment(open({ color: "Trắng", size: "M", variantId: "white_m" }))
    useDesignStore.getState().setColor(colorOf("Đen"))
    expect(useDesignStore.getState().garment?.variantId).toBe("black_m")
  })
})

describe("size and price", () => {
  const priced = toVariantChoices({
    ...product,
    variants: product.variants.map((v, i) => ({ ...v, calculated_price: { calculated_amount: 200_000 + i * 10_000 } })),
  })
  const garment = resolveGarment({ productId: "p", variants: priced, search: { color: "Trắng" } })

  it("shows a price before a size is chosen, then the price of that size", () => {
    expect(unitPrice(garment)).toBe(200_000)
    expect(unitPrice(withSize(garment, "L"))).toBe(220_000)
  })

  it("has no price for a variant that is not sold", () => {
    expect(unitPrice(withSize(resolveGarment({ productId: "p", variants, search: { color: "Trắng" } }), "M"))).toBeNull()
  })

  it("knows which sizes the colour comes in", () => {
    expect(isSizeAvailable(garment, "L")).toBe(true)
    expect(isSizeAvailable(withColor(garment, colorOf("Đen")), "L")).toBe(false)
  })

  it("says why a colour cannot be ordered: not made in this size, or not priced yet", () => {
    expect(colorProblem(withSize(garment, "L"), colorOf("Đen"))).toBe("Đen: không có size L")
    expect(colorProblem(withSize(garment, "M"), colorOf("Đen"))).toBeNull()
    const unpriced = resolveGarment({ productId: "p", variants, search: { color: "Trắng", size: "M" } })
    expect(colorProblem(unpriced, colorOf("Đen"))).toBe("Đen: chưa có giá")
    expect(isSizeAvailable(unpriced, "M")).toBe(false)
  })
})
