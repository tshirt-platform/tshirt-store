import { describe, expect, it } from "vitest"
import type { ObjectInfo } from "@/lib/canvas/objects"
import { firstProblem } from "../problems"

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
})
