import { describe, expect, it } from "vitest"
import type { ObjectInfo } from "@/lib/canvas/objects"
import { firstProblem, PLAIN, type Surface } from "../problems"

const red = { name: "Đỏ", hex: "#C8102E", is_dark: true, needs_underbase: true }
const info = (over: Partial<ObjectInfo>) =>
  ({ id: 1, kind: "image", label: "x", hidden: false, locked: false, widthCm: 20, angle: 0, outside: false, sharpCm: null, ...over }) as ObjectInfo
const faded = { content: "a", fades: true } as ObjectInfo["text"]

describe("firstProblem", () => {
  it("says nothing about a design that will print well", () => {
    expect(firstProblem([info({}), info({ id: 2, sharpCm: 30 })], red)).toBeNull()
  })

  it("puts what gets cut off before what is hard to read, and that before what is soft", () => {
    const all = [info({ id: 1, sharpCm: 8 }), info({ id: 2, text: faded }), info({ id: 3, outside: true })]
    expect(firstProblem(all, red)).toMatchObject({ kind: "outside", ids: [3] })
    expect(firstProblem(all.slice(0, 2), red)).toMatchObject({ kind: "fades", ids: [2], repair: "Đổi sang trắng" })
    expect(firstProblem(all.slice(0, 1), red)).toMatchObject({ kind: "soft", ids: [1], repair: "Thu về 8 cm" })
  })

  it("ignores hidden objects", () => {
    expect(firstProblem([info({ outside: true, hidden: true })], red)).toBeNull()
  })

  const white = { name: "Trắng", hex: "#F4F4F0", is_dark: false, needs_underbase: false }
  const on = (over: Partial<Surface>, limits: Partial<Surface["limits"]>): Surface => ({ ...PLAIN, ...over, limits: { ...PLAIN.limits, ...limits } })
  const ink = (thinnestMm: number | null, ...colors: string[]) => ({ thinnestMm, colors })

  it("offers a light cloth when the print would not show on this one", () => {
    const bag = on({ noun: "túi", lightColor: white }, { lightClothOnly: true })
    expect(firstProblem([info({})], red, bag)).toMatchObject({ kind: "cloth", message: "Hình in không hiện rõ trên túi đỏ", repair: "Đổi sang túi trắng", color: white })
    expect(firstProblem([info({})], red, { ...bag, lightColor: null })?.repair).toBeNull()
    expect(firstProblem([info({})], white, bag)).toBeNull()
    expect(firstProblem([], red, bag)).toBeNull()
  })

  it("enlarges what is too thin, where there is room for it", () => {
    const thin = info({ widthCm: 5, heightCm: 2, ink: ink(0.25) })
    const problem = firstProblem([thin], white, on({ widthCm: 20, heightCm: 20 }, { minLineMm: 0.5 }))
    expect(problem).toMatchObject({ kind: "thin", ids: [1], repair: "Phóng to cho đủ dày" })
    expect(problem?.grow).toBeCloseTo(2.04)
    expect(firstProblem([thin], white, on({ widthCm: 9, heightCm: 9 }, { minLineMm: 0.5 }))?.repair).toBeNull()
    expect(firstProblem([info({ ink: ink(0.5) })], white, on({}, { minLineMm: 0.5 }))).toBeNull()
  })

  it("counts the colours of the whole side", () => {
    const parts = [info({ ink: ink(null, "#ffffff", "#ff0000") }), info({ id: 2, ink: ink(null, "#fefefe", "#0000ff") })]
    expect(firstProblem(parts, white, on({}, { maxColors: 3 }))).toBeNull()
    expect(firstProblem(parts, white, on({}, { maxColors: 2 }))?.message).toBe("Hình có 3 màu, chỉ in được 2 màu")
  })
})
