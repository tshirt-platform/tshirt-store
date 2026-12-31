import { describe, expect, it } from "vitest"
import { layoutForGarment } from "../garment"
import { sizeText } from "../garment-words"
import { resolveGarment } from "../resolve-garment"

const metadata = {
  print_config: {
    shirt_type: "polo",
    size_chart: [{ size: "S", shoulder: 42, chest: 96, length: 68 }],
    neck_drop_front_cm: 7,
    neck_drop_back_cm: 2,
    colors: [
      { name: "Đen", hex: "#101010", is_dark: true, needs_underbase: true },
      { name: "Trắng", hex: "#FFFFFF", is_dark: false, needs_underbase: false },
    ],
  },
}

describe("sizeText", () => {
  it("does not say size twice", () => {
    expect(sizeText("M")).toBe("size M")
    expect(sizeText("Một cỡ")).toBe("một cỡ")
  })
})

describe("what is chosen from the start", () => {
  const one = { ...metadata.print_config, size_chart: [{ size: "Một cỡ", shoulder: 35, chest: 70, length: 40 }] }
  const only = (color: string) => [{ id: "v1", color, size: "Một cỡ", price: 129000 }]
  const colors = [
    { name: "Trắng", hex: "#FFFFFF", is_dark: false, needs_underbase: false },
    { name: "Kem", hex: "#E6DCC6", is_dark: false, needs_underbase: true },
  ]
  const resolve = (color: string, search = {}) =>
    resolveGarment({ productId: "p", handle: "tote", metadata: { print_config: { ...one, shirt_type: "tote", colors } }, variants: only(color), search })

  it("is a colour the product is sold in, white when there is a choice", () => {
    expect(resolve("Kem")).toMatchObject({ color: { name: "Kem" }, size: "Một cỡ", variantId: "v1" })
    expect(resolve("Trắng").color.name).toBe("Trắng")
  })

  it("is not a colour without a price", () => {
    const variants = [...only("Trắng").map((v) => ({ ...v, price: null })), ...only("Kem")]
    const print_config = { ...one, shirt_type: "tote", colors }
    expect(resolveGarment({ productId: "p", metadata: { print_config }, variants }).color.name).toBe("Kem")
  })

  it("takes a size however it is written", () => {
    expect(resolve("Kem", { size: " một CỠ " }).size).toBe("Một cỡ")
  })

  it("ignores a size nobody sells, except for one already in the cart", () => {
    expect(resolve("Kem", { size: "XYZ" }).size).toBe("Một cỡ")
    expect(resolve("Kem", { size: "XYZ", edit: "true", lineItemId: "li" }).size).toBe("XYZ")
  })
})

describe("resolveGarment", () => {
  it("uses the product's own print config and the colour from the URL", () => {
    const g = resolveGarment({
      productId: "prod_1",
      handle: "tshirt-basic",
      metadata,
      search: { color: "Đen", size: "L", variantId: "variant_9", qty: "3" },
    })
    expect(g.usesDefaultConfig).toBe(false)
    expect(g.shirtType).toBe("polo")
    expect(g.color.hex).toBe("#101010")
    expect(g.size).toBe("L")
    expect(g.variantId).toBe("variant_9")
    expect(g.quantity).toBe(3)
  })

  it("falls back to the default config and white when data is missing", () => {
    const g = resolveGarment({ productId: "prod_01" })
    expect(g.usesDefaultConfig).toBe(true)
    expect(g.color.name).toBe("Trắng")
    expect(g.size).toBeNull()
    expect(g.variantId).toBeNull()
    expect(g.quantity).toBe(1)
  })

  it("falls back and reports why when the stored config is malformed", () => {
    const g = resolveGarment({
      productId: "p",
      metadata: { print_config: { size_chart: [] } },
    })
    expect(g.usesDefaultConfig).toBe(true)
    expect(g.configError).toContain("malformed")
  })

  it("falls back when the print would not fit on the garment", () => {
    const g = resolveGarment({
      productId: "p",
      metadata: {
        print_config: {
          ...metadata.print_config,
          size_chart: [{ size: "S", shoulder: 42, chest: 96, length: 30 }],
        },
      },
    })
    expect(g.usesDefaultConfig).toBe(true)
    expect(g.configError).toContain("does not fit")
  })

  it("reports no error when there is simply no config", () => {
    expect(resolveGarment({ productId: "p" }).configError).toBeNull()
  })

  it("ignores an unknown colour and clamps the quantity", () => {
    const g = resolveGarment({
      productId: "p",
      metadata,
      search: { color: "Tím", qty: "9999" },
    })
    expect(g.color.name).toBe("Trắng")
    expect(g.quantity).toBe(100)
    expect(resolveGarment({ productId: "p", search: { qty: "abc" } }).quantity).toBe(1)
  })

  it("accepts array-valued query params", () => {
    const g = resolveGarment({ productId: "p", search: { color: ["Navy", "Đỏ"] } })
    expect(g.color.name).toBe("Navy")
  })

  it("infers the shirt type from the handle when the config has none", () => {
    const g = resolveGarment({ productId: "p", handle: "hoodie" })
    expect(g.shirtType).toBe("hoodie")
  })

  it("prints a hoodie or polo at its own size when nobody set the type", () => {
    const untyped = { ...metadata.print_config, shirt_type: undefined }
    const sizeOf = (handle: string, own?: object) => {
      const g = resolveGarment({ productId: "p", handle, metadata: own && { print_config: own } })
      expect(g.configError).toBeNull()
      return layoutForGarment(g, "front").area.widthMm
    }
    expect(sizeOf("tshirt-basic")).toBeCloseTo(350)
    for (const handle of ["hoodie", "polo-classic"]) {
      expect(sizeOf(handle)).toBeLessThan(280)
      expect(sizeOf(handle, untyped)).toBeLessThan(280)
    }
  })
})

describe("edit mode", () => {
  it("is on only when edit=true comes with a line item id", () => {
    const on = resolveGarment({ productId: "p", search: { edit: "true", lineItemId: "cali_1" } })
    expect(on.editLineItemId).toBe("cali_1")
    expect(resolveGarment({ productId: "p", search: { edit: "true" } }).editLineItemId).toBeNull()
    expect(resolveGarment({ productId: "p", search: { lineItemId: "cali_1" } }).editLineItemId).toBeNull()
    expect(resolveGarment({ productId: "p", search: { edit: "false", lineItemId: "x" } }).editLineItemId).toBeNull()
    expect(resolveGarment({ productId: "p" }).editLineItemId).toBeNull()
  })
})

describe("layoutForGarment", () => {
  it("builds a layout for each side from the garment's own measurements", () => {
    const g = resolveGarment({ productId: "p" })
    const front = layoutForGarment(g, "front")
    const back = layoutForGarment(g, "back")
    expect(front.area.topOffsetMm).toBe(120)
    expect(back.area.topOffsetMm).toBe(65)
    expect(front.art.garment.shadow).toContain("front")
    expect(back.art.garment.shadow).toContain("back")
    expect(front.width).toBe(back.width)
    expect(front.height).toBeCloseTo(back.height, 6)
  })
})
