import { describe, expect, it } from "vitest"
import { missingSvgSize, withSvgSize } from "../svg-size"

const shown = { width: 300, height: 150 }

describe("missingSvgSize", () => {
  it("takes the proportions from the viewBox", () => {
    expect(missingSvgSize("", "", "0 0 50 25", shown)).toEqual({ width: 1000, height: 500, viewBox: "0 0 50 25" })
    expect(missingSvgSize("100%", "100%", "0,0,10,20", shown)).toMatchObject({ width: 500, height: 1000 })
  })

  it("turns what the browser shows into the viewBox when there is none", () => {
    const size = { width: 300, height: 150, viewBox: "0 0 300 150" }
    expect(missingSvgSize("", "", "", shown)).toEqual(size)
    expect(missingSvgSize("100%", "100%", "0 0 0 0", shown)).toEqual(size)
    expect(missingSvgSize("250", "", "", { width: 250, height: 150 })).toMatchObject({ width: 250, height: 150 })
  })

  it("leaves a drawing with its own size alone", () => {
    expect(missingSvgSize("40mm", "30mm", "0 0 4 3", shown)).toBeNull()
    expect(missingSvgSize("400", "300", "", shown)).toBeNull()
  })
})

describe("withSvgSize", () => {
  it("returns photos as they are", async () => {
    const png = new Blob(["x"], { type: "image/png" })
    expect(await withSvgSize(png)).toBe(png)
  })
})
