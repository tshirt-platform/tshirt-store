import { describe, expect, it } from "vitest"
import { buildLookup, LOOKUP_WIDTH, NOWHERE, pointAt, type Mesh } from "../mesh"

// A print hanging straight: 400 wide, 600 high, from (300, 300)
const straight: Mesh = [0, 1, 2, 3].map((row) => [0, 1, 2].map((col): [number, number] => [300 + col * 200, 300 + row * 200]))

describe("pointAt", () => {
  it("goes through every point of the mesh", () => {
    const bent = straight.map((row, r) => row.map(([x, y], c): [number, number] => [x + c * r * 7, y - (c === 1 ? 25 : 0)]))
    bent.forEach((row, r) =>
      row.forEach(([x, y], c) => {
        const [px, py] = pointAt(bent, c / 2, r / 3)
        expect(px).toBeCloseTo(x, 6)
        expect(py).toBeCloseTo(y, 6)
      })
    )
  })

  it("keeps a straight mesh straight in between", () => {
    const [x, y] = pointAt(straight, 0.25, 0.5)
    expect(x).toBeCloseTo(400, 6)
    expect(y).toBeCloseTo(600, 6)
  })
})

describe("buildLookup", () => {
  const lookup = buildLookup({ mesh: straight, width: 1000, height: 1250 })
  const at = (x: number, y: number) => {
    const i = (Math.floor((y * LOOKUP_WIDTH) / 1000) * lookup.width + Math.floor((x * LOOKUP_WIDTH) / 1000)) * 2
    return [lookup.data[i], lookup.data[i + 1]]
  }

  it("has the shape of the photo", () => {
    expect([lookup.width, lookup.height]).toEqual([300, 375])
  })

  it("is the inverse of pointAt", () => {
    const [u, v] = at(500, 600)
    expect(u).toBeCloseTo(0.5, 1)
    expect(v).toBeCloseTo(0.5, 1)
  })

  it("leaves the rest of the photo alone", () => {
    expect(at(50, 50)).toEqual([NOWHERE, NOWHERE])
    expect(at(950, 1200)).toEqual([NOWHERE, NOWHERE])
  })
})
