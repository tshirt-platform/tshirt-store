import { describe, expect, it } from "vitest"
import { artworkUrl, printRect } from "../artwork"

describe("artworkUrl", () => {
  it("finds the design behind a preview or a print file", () => {
    expect(artworkUrl("https://cdn.example.com/designs/f80f2e9d-e926/front.jpg")).toBe("/api/design-art/f80f2e9d-e926/front")
    expect(artworkUrl("http://localhost:9000/static/designs/f80f2e9d-e926/back.png")).toBe("/api/design-art/f80f2e9d-e926/back")
  })

  it("leaves other pictures alone", () => {
    expect(artworkUrl("https://example.com/shirt.jpg")).toBeNull()
    expect(artworkUrl("https://example.com/designs/../front.jpg")).toBeNull()
  })
})

describe("printRect", () => {
  it("fills the sheet with a full print", () => {
    expect(printRect({ side: "front", width_mm: 350, height_mm: 500, top_mm: 120 })).toEqual({ x: 0, y: 0, width: 1, height: 1 })
    expect(printRect(null)).toEqual({ x: 0, y: 0, width: 1, height: 1 })
  })

  it("centres a smaller print below the collar", () => {
    const rect = printRect({ side: "front", width_mm: 175, height_mm: 250, top_mm: 170 })
    expect(rect).toEqual({ x: 0.25, y: 0.1, width: 0.5, height: 0.5 })
  })
})
