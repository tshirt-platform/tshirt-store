import { describe, expect, it } from "vitest"
import { withSvgSize } from "../svg-size"

const svg = (text: string) => new Blob([text], { type: "image/svg+xml" })
const sized = async (text: string) => (await withSvgSize(svg(text))).text()

describe("withSvgSize", () => {
  it("takes the proportions from the viewBox and leaves the rest alone", async () => {
    expect(await sized(`<?xml version="1.0"?><svg viewBox="0 0 50 25"><text>Áo</text></svg>`)).toBe(
      `<?xml version="1.0"?><svg width="1000" height="500" viewBox="0 0 50 25"><text>Áo</text></svg>`
    )
  })

  it("replaces percentages, which say nothing outside a page", async () => {
    const out = await sized(`<svg width="100%" height='100%' viewBox="0,0,10,20" stroke-width="2"/>`)
    expect(out).toBe(`<svg width="500" height="1000" viewBox="0,0,10,20" stroke-width="2"/>`)
  })

  it("keeps Vietnamese text in the tag, as Inkscape writes the file name there", async () => {
    const out = await sized(`<svg docname="thiết kế “áo”.svg" height="100%" viewBox="0 0 8 8" width="100%"/>`)
    expect(out).toBe(`<svg width="1000" height="1000" docname="thiết kế “áo”.svg" viewBox="0 0 8 8"/>`)
  })

  it("skips a tag inside a comment and keeps quoted brackets", async () => {
    const out = await sized(`<!-- <svg viewBox="0 0 1 1"> --><svg data-a="1>0" viewBox="0 0 10 10"/>`)
    expect(out).toBe(`<!-- <svg viewBox="0 0 1 1"> --><svg width="1000" height="1000" data-a="1>0" viewBox="0 0 10 10"/>`)
  })

  it("returns other files as they are", async () => {
    const png = new Blob(["x"], { type: "image/png" })
    expect(await withSvgSize(png)).toBe(png)
    for (const text of [`<svg width="40mm" height="30mm" viewBox="0 0 4 3"/>`, "<svg/>", "not an svg"]) {
      const file = svg(text)
      expect(await withSvgSize(file)).toBe(file)
    }
  })
})
