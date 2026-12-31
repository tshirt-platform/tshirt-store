import { describe, expect, it } from "vitest"
import type { DesignSide } from "@tshirt-platform/shared"
import { mockup } from "@/lib/mockup/__tests__/fixture"
import { closestView, viewsFor } from "../preview-views"

const [LIGHT, DARK, BACK] = ["aaaaaaaaaaaa", "bbbbbbbbbbbb", "cccccccccccc"]
const mockups = {
  front: [mockup({ id: LIGHT }), mockup({ id: DARK, dark: true })],
  back: [mockup({ id: BACK })],
}
const BOTH = ["front", "back"] as DesignSide[]
const keys = (hex: string) => viewsFor(mockups, hex, "tshirt", BOTH).map((v) => v.key)

describe("viewsFor", () => {
  it("shows black shirts for black fabric and white ones for the rest", () => {
    expect(keys("#ffffff")).toEqual([LIGHT, BACK, "turn"])
    expect(keys("#1a1a1a")[0]).toBe(DARK)
  })

  it("falls back to drawings, and offers the 3D T-shirt only for T-shirts", () => {
    expect(viewsFor({ front: [], back: [] }, "#ffffff", "hoodie", BOTH).map((v) => v.key)).toEqual(["flat-front", "flat-back"])
  })

  it("leaves out sides that are not printed, and never puts a bag on a person", () => {
    expect(viewsFor(mockups, "#ffffff", "longsleeve", ["front"]).map((v) => v.key)).toEqual([LIGHT])
    expect(viewsFor(mockups, "#ffffff", "tote", ["front"]).map((v) => v.key)).toEqual(["flat-front"])
  })
})

describe("closestView", () => {
  const views = viewsFor(mockups, "#ffffff", "tshirt", BOTH)
  it("starts on a side that has a design", () => {
    expect(closestView(views, null, "back").key).toBe(BACK)
  })
  it("keeps the side when the photo is not offered in the new colour", () => {
    const [black] = viewsFor(mockups, "#1a1a1a", "tshirt", BOTH)
    expect(closestView(views, black, "back").key).toBe(LIGHT)
  })
})
