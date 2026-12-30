import { Object3D } from "three"
import { describe, expect, it } from "vitest"
import { act } from "../acting"
import { vec } from "../shapes"
import { moveShirt } from "../shirt-path"
import { during, END, ENTER, frameAt, HOLD, walk } from "../timeline"

const STEP = 0.01
const moments = Array.from({ length: Math.round(END / STEP) }, (_, i) => i * STEP)

describe("scene time", () => {
  it("enters every step before the point where it waits", () => {
    ENTER.forEach((enter, i) => {
      expect(enter).toBeLessThan(HOLD[i])
      if (i > 0) expect(enter).toBeGreaterThan(HOLD[i - 1])
    })
    expect(HOLD[HOLD.length - 1]).toBeLessThan(END)
  })

  it("reaches both ends of a walk and stays between them", () => {
    const keys = [[1, 0], [2, 10]] as const
    expect([walk(0, keys), walk(1.5, keys), walk(3, keys)]).toEqual([0, 5, 10])
    expect(during(1.5, [1, 1.2, 1.8, 2])).toBe(1)
    expect(during(3, [1, 1.2, 1.8, 2])).toBe(0)
  })
})

describe("shirt and drop", () => {
  it("never lets the shirt jump from one place to another", () => {
    const shirt = new Object3D()
    let before = null
    for (const t of moments) {
      moveShirt(shirt, frameAt(t, 0))
      if (!shirt.visible) continue
      if (before) expect(shirt.position.distanceTo(before), `at ${t.toFixed(2)}`).toBeLessThan(0.12)
      before = shirt.position.clone()
    }
  })

  it("gives the drop a pose at every moment", () => {
    const grips = { shirt: new Object3D(), pressHandle: () => vec(), printButton: () => vec(), boxSide: () => vec() }
    for (const t of moments) {
      const { feet, hands, look, ...body } = act(frameAt(t, t), { x: 0, y: 0 }, grips)
      const numbers = [...feet.flatMap((f) => Object.values(f)), ...hands.flatMap((h) => h.toArray()), ...Object.values(look), body.x, body.y, body.z, body.lean]
      expect(numbers.every(Number.isFinite), `at ${t.toFixed(2)}`).toBe(true)
    }
  })
})
