import { afterEach, describe, expect, it, vi } from "vitest"
import type { TrackedItem, TrackedJob } from "../api"
import { artworkUrl, blankShirts, boughtOf, printedShirts, printRect } from "../artwork"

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

const url = (side: string) => `https://cdn.example.com/designs/f80f2e9d-e926/${side}.jpg`
const item = (id: string, hex: string, ...sides: ("front" | "back")[]): TrackedItem => ({
  id, title: "Tee", quantity: 1, unit_price: 1, thumbnail: null, garment: { color_hex: hex },
  designs: sides.map((side) => ({ side, image_url: url(side) })),
})
const job = (order_item_id: string, side: "front" | "back", status: string): TrackedJob => ({ id: `${order_item_id}${side}`, order_item_id, side, status, tracking_number: null })

describe("boughtOf", () => {
  it("leaves out what was cancelled, and keeps a shirt with no print jobs yet", () => {
    const items = [item("a", "#ff0000", "front"), item("b", "#0000ff", "front", "back"), item("c", "#00ff00", "front")]
    const bought = boughtOf(items, [job("a", "front", "cancelled"), job("b", "front", "cancelled"), job("b", "back", "delivered")])
    expect(bought.map((b) => [b.garment?.color_hex, b.designs.map((d) => d.side)])).toEqual([["#0000ff", ["back"]], ["#00ff00", ["front"]]])
  })
})

describe("shirts of the order", () => {
  afterEach(() => vi.unstubAllGlobals())
  const canvas = () => {
    const drawImage = vi.fn()
    vi.stubGlobal("document", { createElement: () => ({ getContext: () => ({ drawImage }) }) })
    return drawImage
  }

  it("have their own colour before and without their print", async () => {
    const drawImage = canvas()
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({ ok: false }).mockRejectedValueOnce(new Error("offline")))
    const items = [item("a", "#1a1a1a", "front"), item("b", "#f5f0e1", "front")]
    expect(blankShirts(items)).toMatchObject([{ cloth: "#1a1a1a", dark: true }, { cloth: "#f5f0e1", dark: false }])
    expect((await printedShirts(items)).map((s) => s.cloth)).toEqual(["#1a1a1a", "#f5f0e1"])
    expect(drawImage).not.toHaveBeenCalled()
  })

  it("know when the only print is on the back", async () => {
    const drawImage = canvas()
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, blob: async () => ({}) }))
    vi.stubGlobal("createImageBitmap", async () => ({ close: () => {} }))
    const [back, both] = await printedShirts([item("a", "#ffffff", "back"), item("b", "#ffffff", "back", "front")])
    expect([back.onBack, both.onBack]).toEqual([true, false])
    expect(fetch).toHaveBeenCalledWith("/api/design-art/f80f2e9d-e926/back")
    expect(fetch).toHaveBeenCalledWith("/api/design-art/f80f2e9d-e926/front")
    expect(drawImage).toHaveBeenCalledTimes(2)
  })
})
