import { describe, expect, it } from "vitest"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { fieldsIn, newRow, wordsOf } from "../fields"
import { problemsOf } from "../problems"
import type { Field } from "../types"

const garment = resolveGarment({ productId: "p" })
const BOTH: Field[] = ["name", "number"]
const check = (row: Parameters<typeof newRow>[0], others: Parameters<typeof newRow>[0][] = [], tooLong: Field[] = []) => {
  const own = newRow({ size: "M", ...row })
  return problemsOf(own, [own, ...others.map((o) => newRow(o))], BOTH, garment, tooLong).map((p) => p.stops)
}

describe("what is wrong with a row", () => {
  it("is nothing for an ordinary one", () => {
    expect(check({ name: "Nguyễn Thị Ánh Tuyết", number: "07" })).toEqual([])
    expect(check({ name: "McDonald Đỗ", number: "7" })).toEqual([])
    expect(check({ name: "NGUYỄN ỨNG", number: "7" })).toEqual([])
  })

  it("stops without a size, without anything to print, and with what no font has", () => {
    expect(check({ name: "An", number: "1", size: null })).toEqual([true])
    expect(check({})).toEqual([true])
    expect(check({ name: "An 😀", number: "1" })).toEqual([true])
  })

  it("stops at names from a list in an old font", () => {
    expect(check({ name: "NguyÔn", number: "1" })).toEqual([true])
    expect(check({ name: "TrÇn", number: "1" })).toEqual([true])
  })

  it("stops when a name is too wide even when set smaller", () => {
    expect(check({ name: "An", number: "1" }, [], ["name"])).toEqual([true])
  })

  it("only warns about a missing name, and about the same number or name twice", () => {
    expect(check({ number: "1" })).toEqual([false])
    expect(check({ name: "An", number: "7" }, [{ name: "an", number: "7" }])).toEqual([false, false])
  })
})

describe("the words of one person", () => {
  it("are tidy, in capitals, and only for the places there are", () => {
    expect(wordsOf({ name: " phương  thảo ", number: "07" }, ["name"], true)).toEqual({ name: "PHƯƠNG THẢO", number: null })
    expect(wordsOf({ name: "Thảo", number: " " }, BOTH, false)).toEqual({ name: "Thảo", number: null })
  })

  it("are asked for by the frames of a scene that are visible", () => {
    expect(fieldsIn(JSON.stringify({ objects: [{ fills: "number" }, { fills: "name", visible: false }, { fills: "x" }] }))).toEqual(["number"])
    expect(fieldsIn("no scene")).toEqual([])
  })
})
