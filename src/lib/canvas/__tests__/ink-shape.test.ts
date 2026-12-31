import { describe, expect, it } from "vitest"
import { distinctInks, inksOf, thinnestRun } from "../ink-shape"

/** Paints rectangles [x, y, w, h, r, g, b] on an empty sheet */
function sheet(width: number, height: number, ...rects: number[][]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4)
  for (const [x, y, w, h, r = 0, g = 0, b = 0] of rects) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) data.set([r, g, b, 255], (j * width + i) * 4)
  }
  return data
}

describe("thinnestRun", () => {
  it("finds a hairline beside something heavy, whichever way it runs", () => {
    expect(thinnestRun(sheet(100, 100, [10, 10, 40, 40], [60, 10, 2, 80]), 100, 100, 0.005)).toBe(2)
    expect(thinnestRun(sheet(100, 100, [10, 10, 40, 40], [5, 70, 80, 3]), 100, 100, 0.005)).toBe(3)
  })
  it("does not take a speck for a line, nor a photo without edges", () => {
    expect(thinnestRun(sheet(100, 100, [10, 10, 60, 60], [90, 90, 1, 1]), 100, 100, 0.005)).toBe(60)
    expect(thinnestRun(sheet(20, 20, [0, 0, 20, 20]), 20, 20, 0.005)).toBeNull()
    expect(thinnestRun(sheet(20, 20), 20, 20, 0.005)).toBeNull()
  })
})

describe("inks", () => {
  it("counts colours that need their own ink, not shades of one", () => {
    const art = sheet(100, 100, [0, 0, 50, 50, 200, 20, 20], [50, 0, 50, 50, 210, 30, 25], [0, 50, 50, 50, 20, 30, 200], [70, 70, 3, 3, 0, 255, 0])
    expect(inksOf(art)).toHaveLength(2)
  })
  it("merges the same colour from several objects", () => {
    expect(distinctInks(["#ffffff", "#fdfdfd", "#111111"])).toEqual(["#ffffff", "#111111"])
  })
})
