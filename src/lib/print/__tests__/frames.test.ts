import { DEFAULT_PRINT_CONFIG_META, toArtRect } from "@tshirt-platform/shared"
import { describe, expect, it } from "vitest"
import { isSmallFrame, viewportFor } from "@/lib/canvas/camera"
import { fitLines } from "@/lib/canvas/templates"
import { STARTER_LINES } from "@/lib/canvas/__tests__/starter-lines"
import { stripHeight } from "@/lib/design/export"
import { printRectInArt } from "@/lib/design/flat-preview"
import { buildCartMetadata } from "@/lib/design/save"
import { effectiveDpi, viewBounds } from "../editor-layout"
import { layoutForGarment, sidesOf } from "../garment"
import { resolveGarment } from "../resolve-garment"
import { polo, SCREEN, tote, withPrint } from "./fixture"

describe("a product with its own frames", () => {
  it("is designed in its frame, at its resolution, on the sides it is printed on", () => {
    const garment = polo()
    expect(sidesOf(garment)).toEqual(["front"])
    const layout = layoutForGarment(garment, "front")
    expect([layout.width, layout.height]).toEqual([800, 800])
    expect(layout.area).toMatchObject({ dpi: 200, widthPx: Math.round((90 / 25.4) * 200) })
    expect(layout.limits).toEqual({ minImageDpi: 100, minLineMm: 0.5, maxColors: 3, lightClothOnly: false })
    expect(effectiveDpi(1 / layout.multiplier, layout)).toBeCloseTo(200)
  })

  it("lies off the middle by its offset, on the drawn garment too", () => {
    const { art, area, ...layout } = layoutForGarment(polo(), "front")
    const got = printRectInArt({ art, area, ...layout })
    const expected = toArtRect(area, art.garment.calibration)
    expect(Math.abs(got.x - expected.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(got.y - expected.y)).toBeLessThanOrEqual(1)
    expect(got.x).toBeGreaterThan(art.garment.calibration.centerX)
  })

  it("tells the shop where, how large and how", () => {
    const [design] = buildCartMetadata(polo({ size: "M" }), [{ side: "front", pngUrl: "a", jsonUrl: "b", previewUrl: "c" }]).designs
    expect(design.placement).toMatchObject({ horizontal_offset_mm: 100, dpi: 200, garment_type: "polo", method: "screen", max_colors: 3 })
  })

  it("cannot be ordered when its frames are unreadable, and older settings are not held to that", () => {
    expect(withPrint({}, { ...SCREEN, frames: {} }).printBroken).toBe(true)
    expect(resolveGarment({ productId: "p", metadata: { print_config: { nonsense: true } } }).printBroken).toBe(false)
  })
})

describe("the view", () => {
  const screen = { width: 1400, height: 900 }
  const insets = { left: 0, right: 0, top: 68, bottom: 96 }

  it("goes close to a chest logo and shows cloth around it, and leaves ordinary prints as they were", () => {
    const small = layoutForGarment(polo(), "front")
    expect(isSmallFrame(small)).toBe(true)
    const near = viewportFor(small, screen, { insets, closeUp: true }).zoom * small.width
    expect(near).toBeGreaterThan(300)
    expect(near).toBeLessThan(620)
    for (const shirt_type of ["tshirt", "polo", "hoodie", "longsleeve"]) {
      const plain = resolveGarment({ productId: "p", metadata: { print_config: { ...DEFAULT_PRINT_CONFIG_META, shirt_type } } })
      for (const side of sidesOf(plain)) expect(isSmallFrame(layoutForGarment(plain, side))).toBe(false)
    }
  })

  it("has the frame inside the garment", () => {
    for (const garment of [polo(), tote()]) {
      const layout = layoutForGarment(garment, "front")
      const cloth = viewBounds(layout)
      expect(cloth.left).toBeLessThan(0)
      expect(cloth.top).toBeLessThan(0)
      expect(cloth.left + cloth.width).toBeGreaterThan(layout.width)
      expect(cloth.top + cloth.height).toBeGreaterThan(layout.height)
    }
  })
})

describe("fitting into a frame", () => {
  const lines = STARTER_LINES

  it("leaves templates alone on a chest print and shrinks them into a wide strip", () => {
    expect(fitLines(lines, { width: 800, height: 1143 })).toBe(lines)
    const { height, width } = layoutForGarment(tote(), "front")
    for (const line of fitLines(lines, { width, height })) {
      expect(line.y).toBeGreaterThan(0)
      expect(line.y).toBeLessThan(height)
      expect(line.width).toBeLessThan(width * 0.5)
    }
  })

  it("keeps the strips of a print file within what a phone gives a canvas", () => {
    expect(stripHeight(4134)).toBe(1024)
    expect(stripHeight(12000) * 12000).toBeLessThanOrEqual(4_300_000)
  })
})
