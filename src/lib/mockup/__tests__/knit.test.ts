import { describe, expect, it } from "vitest"
import { KNIT_SIZE, knitTile, pixelsPerMm } from "@/lib/mockup/knit"
import type { Mesh } from "@/lib/mockup/mesh"

const row = (y: number): Mesh[number] => [[300, y], [500, y], [700, y]]
const FLAT: Mesh = [row(300), row(500), row(700), row(900)]

describe("the knit", () => {
  it("is the same as tshirt-render's", () => {
    // tshirt-render checks the same numbers in tests/test_mesh_and_compose.py
    expect(pixelsPerMm(FLAT, 1800)).toBe(2)
    const tile = knitTile(2)
    const at = (y: number, x: number) => tile[y * KNIT_SIZE + x]
    expect([at(0, 0), at(17, 400), at(511, 511), tile.reduce((a, b) => a + b, 0)]).toEqual([136, 136, 162, 33554838])
  })
})
