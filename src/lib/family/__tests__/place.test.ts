import { describe, expect, it } from "vitest"
import { toGarmentMeasurements } from "@tshirt-platform/shared"
import { layoutForGarment } from "@/lib/print/garment"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { collarless, kids } from "./garments"
import { cutOf, dpiOf, garmentFor, groupSides, printedMm, sceneBox, slotOf, slotsFor } from "../place"
import { hasWhiteSheet, inkBox } from "../read-picture"
import type { Person } from "../types"

const adult = resolveGarment({ productId: "adult", title: "Áo thun" })
const child = { ...resolveGarment({ productId: "child", title: "Áo bé" }), config: kids(adult.config) }
const person = (productId: string): Person => ({ key: productId, name: "", productId, color: adult.color.name, size: null, picture: null })
const box = (width: number, height: number) => ({ left: 0, top: 0, width, height })

describe("the place of pictures in a group", () => {
  it("puts tall and wide pictures at the same distance from the collar, in the middle", () => {
    const slot = slotOf(adult, "front")!
    const layout = layoutForGarment(adult, "front")
    const measures = toGarmentMeasurements(adult.config)
    const [tall, wide] = [box(300, 900), box(900, 300)].map((cut) => sceneBox(cut, slot, layout, measures))
    expect(tall.top).toBeCloseTo(wide.top)
    expect(tall.left + tall.width / 2).toBeCloseTo(wide.left + wide.width / 2)
    expect(wide.left).toBeGreaterThanOrEqual(0)
    expect(tall.top + tall.height).toBeLessThanOrEqual(layout.height + 0.01)
    expect(tall.width / tall.height).toBeCloseTo(1 / 3)
  })

  it("keeps a smaller slot on a child's shirt, and the distance when all are made smaller", () => {
    const people = [person("adult"), person("child")]
    const full = slotsFor({ side: "front", scale: 1, people }, [adult, child])!
    expect(full.get("child")!.width_mm).toBeLessThan(full.get("adult")!.width_mm)
    expect(full.get("child")!.top_mm).toBeLessThan(full.get("adult")!.top_mm)
    const half = slotsFor({ side: "front", scale: 0.5, people }, [adult, child])!
    expect(half.get("adult")!.width_mm).toBeCloseTo(full.get("adult")!.width_mm / 2)
    expect(half.get("adult")!.top_mm).toBe(full.get("adult")!.top_mm)
  })

  it("has no place when a product is unknown or is not printed on that side", () => {
    expect(slotsFor({ side: "front", scale: 1, people: [person("gone")] }, [adult])).toBeNull()
    const frontOnly = { ...adult, config: collarless(adult.config) }
    expect(groupSides(frontOnly)).toEqual(["front"])
    expect(slotsFor({ side: "back", scale: 1, people: [person("adult")] }, [frontOnly])).toBeNull()
  })

  it("cuts a square out of the middle of the ink", () => {
    expect(cutOf({ ink: { left: 10, top: 20, width: 100, height: 300 } }, true)).toEqual({ left: 10, top: 120, width: 100, height: 100 })
  })

  it("knows how fine a picture is printed", () => {
    const slot = { width_mm: 254, height_mm: 300, top_mm: 60 }
    expect(dpiOf(box(1000, 1000), slot)).toBeCloseTo(100)
    expect(printedMm(box(1000, 1000), slot)).toEqual({ width: 254, height: 254, top: 60 })
  })

  it("gives nobody a colour or a product that is not there", () => {
    expect(garmentFor({ ...person("adult"), color: "Không có" }, [adult])?.color).toEqual(adult.color)
    expect(garmentFor(person("gone"), [adult])).toBeNull()
  })
})

describe("reading a picture", () => {
  const picture = (width: number, height: number, at: (x: number, y: number) => [number, number, number, number]) => ({
    width, height, data: new Uint8ClampedArray(Array.from({ length: width * height }, (_, i) => at(i % width, Math.floor(i / width))).flat()),
  })

  it("finds the ink inside see-through edges, and nothing in an empty picture", () => {
    expect(inkBox(picture(10, 8, (x, y) => [0, 0, 0, x >= 3 && x <= 5 && y >= 2 && y <= 6 ? 255 : 10]))).toEqual({ left: 3, top: 2, width: 3, height: 5 })
    expect(inkBox(picture(4, 4, () => [0, 0, 0, 0]))).toBeNull()
  })

  it("tells a white sheet from a see-through one and from a photo", () => {
    expect(hasWhiteSheet(picture(8, 8, (x) => (x > 4 ? [200, 0, 0, 255] : [255, 255, 255, 255])))).toBe(false)
    expect(hasWhiteSheet(picture(40, 40, (x, y) => (x > 9 && y > 9 && x < 30 && y < 30 ? [200, 0, 0, 255] : [255, 255, 255, 255])))).toBe(true)
    expect(hasWhiteSheet(picture(8, 8, () => [255, 255, 255, 0]))).toBe(false)
  })
})
