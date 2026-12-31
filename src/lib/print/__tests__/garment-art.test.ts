import { DEFAULT_PRINT_CONFIG_META, toGarmentMeasurements, type ShirtType } from "@tshirt-platform/shared"
import { describe, expect, it } from "vitest"
import { garmentArt } from "../garment-art"
import { bend } from "../garment-bend"

const garment = (shirtType: ShirtType) => ({ ...toGarmentMeasurements(DEFAULT_PRINT_CONFIG_META), shirtType })
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)

describe("bend", () => {
  it("keeps every point within a few millimetres, in absolute and relative commands", () => {
    const [x, y] = numbers(bend("M100 200"))
    expect(Math.hypot(x - 100, y - 200)).toBeLessThan(5)
    expect(bend("M10 10h30v20Z")).toBe(bend("M10 10H40V30Z"))
    expect(numbers(bend("M0 0V400")).slice(-2)[1]).toBeCloseTo(400, -1)
  })
})

describe("garmentArt", () => {
  it("shows a T-shirt as its photo and draws the rest, once each", () => {
    expect(garmentArt(garment("tshirt"), "front").shadow).toMatch(/\.webp$/)
    for (const type of ["longsleeve", "polo", "hoodie", "tote", "other"] as const) {
      const art = garmentArt(garment(type), "front")
      expect(art.mask).toMatch(/^data:image\/svg\+xml,/)
      // A bracket or a quote would end url("…") early
      expect(art.mask).not.toMatch(/[()'"]/)
      expect(garmentArt(garment(type), "front")).toBe(art)
      expect(garmentArt(garment(type), "back").id).not.toBe(art.id)
    }
  })
})
