import { describe, expect, it } from "vitest"
import { closeUp, cropTo, holdInside, restingCamera } from "../view"
import { mockup } from "./fixture"

const photo = mockup()
const inside = (v: { x: number; y: number; w: number; h: number }) => {
  expect(v.x).toBeGreaterThanOrEqual(0)
  expect(v.y).toBeGreaterThanOrEqual(0)
  expect(v.x + v.w).toBeLessThanOrEqual(1 + 1e-9)
  expect(v.y + v.h).toBeLessThanOrEqual(1 + 1e-9)
}

describe("cropTo", () => {
  it.each([
    [1000, 860],
    [375, 410],
    [400, 1200],
  ])("fills a %i × %i frame without stretching the photo", (w, h) => {
    const view = cropTo(photo, w, h, restingCamera(photo))
    inside(view)
    expect((view.w * photo.width) / (view.h * photo.height)).toBeCloseTo(w / h, 6)
    expect(Math.max(view.w, view.h)).toBeCloseTo(1, 6)
  })

  it("stays inside the photo when the focus is at its edge", () => {
    inside(cropTo(photo, 500, 500, { zoom: 3, x: 0.99, y: 0.01 }))
  })
})

describe("closeUp", () => {
  it("looks at the design, not at the middle of the chest", () => {
    const [high, low] = [closeUp(photo, 800, 800, 0.1), closeUp(photo, 800, 800, 0.9)]
    expect(high.y).toBeLessThan(low.y)
    expect(high.x).toBeCloseTo(0.5, 6)
    expect(high.zoom).toBeGreaterThan(1.5)
  })
})

it("holds a dragged camera where the crop still fits", () => {
  const view = { x: 0, y: 0, w: 0.4, h: 0.5 }
  expect(holdInside({ zoom: 2, x: -1, y: 5 }, view)).toEqual({ zoom: 2, x: 0.2, y: 0.75 })
})
