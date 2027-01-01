import { afterEach, describe, expect, it, vi } from "vitest"
import { defaultFont, DESIGN_FONTS, offeredFonts } from "@/lib/canvas/fonts"
import { setDesignSettings } from "../design"
import { DEFAULT_DESIGN as D } from "../design-defaults"
import { readDesign } from "../design-schema"

vi.mock("next/font/google", () => {
  const names = ["Baloo_2", "Be_Vietnam_Pro", "Big_Shoulders", "Bungee", "Dancing_Script", "Inter", "Lobster", "Oswald", "Pacifico", "Playfair_Display", "Saira_Stencil_One"]
  return Object.fromEntries(names.map((name) => [name, () => ({ style: { fontFamily: `'${name}', serif` } })]))
})

const raw = { inks: [{ name: "Nhũ bạc", hex: "#c0c0c0" }], fonts: [{ id: "Cọ", name: "Bút lông", on: true }, { id: "Cao", name: "Cao", on: false }], default_font: "Cọ", product_id: "prod_1", home_colors: 3 }
afterEach(() => setDesignSettings(D))

describe("readDesign", () => {
  it("reads what the shop chose, with the colours as scenes write them", () => {
    expect(readDesign(raw)).toEqual({ inks: [{ name: "Nhũ bạc", hex: "#C0C0C0" }], fonts: raw.fonts, defaultFont: "Cọ", productId: "prod_1", homeColors: 3 })
  })

  it("gives the usual ones for an older backend or nothing usable", () => {
    for (const value of [undefined, null, "x", {}]) expect(readDesign(value)).toEqual(D)
    expect(readDesign({ inks: [{ name: "", hex: "red" }], fonts: [{ id: "Cọ", name: "Cọ", on: false }], home_colors: 0 })).toEqual(D)
  })

  it("leaves out only the entries that make no sense", () => {
    expect(readDesign({ ...raw, inks: [{ name: "A", hex: "#aabbcc" }, { name: "B", hex: "#AABBCC" }, { name: "C" }] }).inks).toEqual([{ name: "A", hex: "#AABBCC" }])
  })
})

describe("the fonts on offer", () => {
  it("are all of them, in the order of before, until the shop chooses", () => {
    expect(offeredFonts().map((f) => f.label)).toEqual(DESIGN_FONTS.map((f) => f.label))
    expect(defaultFont().label).toBe(DESIGN_FONTS[0].label)
  })

  it("follow the shop's switches, order, names and default", () => {
    setDesignSettings(readDesign(raw))
    expect(offeredFonts().map((f) => f.name)).toEqual(["Bút lông"])
    expect(defaultFont().label).toBe("Cọ")
  })

  it("still show one that is switched off for words that are set in it", () => {
    setDesignSettings(readDesign(raw))
    const tall = DESIGN_FONTS.find((f) => f.label === "Cao")
    expect(offeredFonts(tall?.family).map((f) => f.label)).toEqual(["Cọ", "Cao"])
  })

  it("are never none, also when the shop only has fonts this store does not know", () => {
    setDesignSettings({ ...D, fonts: [{ id: "Mới", name: "Mới", on: true }], defaultFont: "Mới" })
    expect(offeredFonts()).toHaveLength(DESIGN_FONTS.length)
    expect(defaultFont().label).toBe(DESIGN_FONTS[0].label)
  })
})
