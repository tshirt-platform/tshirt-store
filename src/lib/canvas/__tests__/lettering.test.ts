import { describe, expect, it } from "vitest"
import { DEFAULT_GARMENT_COLORS } from "@tshirt-platform/shared"
import { layLetters, type LetteringShape, type Pen } from "@/lib/canvas/lettering-layout"
import { inksFor, TEMPLATES } from "@/lib/canvas/templates"
import { contrastRatio } from "@/lib/print/contrast"

/** Every letter is 50 wide, reaches 70 up and 10 down */
const pen = {
  font: "",
  measureText: (t: string) => ({ width: t.length * 50, actualBoundingBoxAscent: 70, actualBoundingBoxDescent: 10 }),
} as unknown as Pen

const shape = (more: Partial<LetteringShape> = {}): LetteringShape => ({
  text: "ABCD",
  family: "x",
  weight: 400,
  size: 100,
  align: "center",
  lineHeight: 1,
  spacing: 0,
  curve: 0,
  outlined: false,
  blocked: false,
  banded: false,
  ...more,
})

describe("layLetters", () => {
  it("keeps a straight line whole, and its box is the ink", () => {
    const { glyphs, width, height } = layLetters(pen, shape())
    expect(glyphs.map((g) => g.text)).toEqual(["ABCD"])
    expect([width, height]).toEqual([200, 80])
  })

  it("arches letter by letter, the same on both sides", () => {
    const up = layLetters(pen, shape({ curve: 60 }))
    expect(up.glyphs.map((g) => g.text)).toEqual(["A", "B", "C", "D"])
    expect(up.glyphs[0].angle).toBeCloseTo(-up.glyphs[3].angle)
    expect(up.glyphs[0].angle).toBeLessThan(0)
    expect(up.left + up.width / 2).toBeCloseTo(0)
    expect(layLetters(pen, shape({ curve: -60 })).glyphs[0].angle).toBeGreaterThan(0)
  })

  it("never runs letters into each other, however many lines are bent", () => {
    for (const text of ["AB", "ABCD\nABC\nABCDE", "ABCDEFGH\nA\nAB\nABC"]) {
      for (const curve of [-100, -60, 20, 60, 100]) {
        const { glyphs } = layLetters(pen, shape({ text, curve, lineHeight: 0.9 }))
        const middles = glyphs.map(({ x, y, angle }) => {
          const [along, over] = [25, -30]
          return [x + along * Math.cos(angle) - over * Math.sin(angle), y + along * Math.sin(angle) + over * Math.cos(angle)]
        })
        middles.forEach(([x, y], i) => {
          for (const [u, v] of middles.slice(i + 1)) expect(Math.hypot(x - u, y - v), `${text} at ${curve}`).toBeGreaterThan(38)
        })
      }
    }
  })

  it("makes room for spacing, outline, shadow and band", () => {
    expect(layLetters(pen, shape({ spacing: 100 })).width).toBe(230)
    const plain = layLetters(pen, shape()).width
    for (const part of ["outlined", "blocked", "banded"] as const) {
      expect(layLetters(pen, shape({ [part]: true })).width).toBeGreaterThan(plain)
    }
  })

  it("has a size without any letters", () => {
    const { width, height } = layLetters(pen, shape({ text: "" }))
    expect(width).toBeGreaterThan(0)
    expect(height).toBeGreaterThan(0)
  })

  it("lines up with the side that is asked for", () => {
    const at = (align: string) => layLetters(pen, shape({ text: "ABCD\nA", align })).glyphs[1].x
    expect([at("left"), at("center"), at("right")]).toEqual([-100, -25, 50])
  })
})

describe("templates", () => {
  const lines = TEMPLATES.flatMap((t) => (t.kind === "text" ? t.lines : []))

  it("can be read on every fabric", () => {
    for (const fabric of DEFAULT_GARMENT_COLORS) {
      for (const line of lines) {
        const { fill, outline, band, block } = inksFor(line, fabric)
        expect(contrastRatio(fill, band || outline || fabric.hex), `${line.text}, ${fabric.name}`).toBeGreaterThanOrEqual(3)
        if (block) expect(contrastRatio(block, fabric.hex), `shadow of ${line.text}, ${fabric.name}`).toBeGreaterThan(1.5)
      }
    }
  })

  it("sit on the chest, inside the print area", () => {
    for (const line of lines) {
      expect(line.width).toBeLessThanOrEqual(760)
      expect(line.y).toBeGreaterThan(100)
      expect(line.y).toBeLessThan(700)
    }
  })
})
