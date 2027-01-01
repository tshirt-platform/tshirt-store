import type { FabricImage } from "fabric"
import { describe, expect, it } from "vitest"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { printedDpi } from "../printed-dpi"

const layout = { multiplier: 5, area: { dpi: 300 } } as EditorLayout
const img = (over: object) => ({ scaleX: 0.4, ...over }) as FabricImage

describe("printedDpi", () => {
  it("is that of the file for a customer's own picture", () => expect(printedDpi(img({}), layout)).toBe(150))
  it("is twice as fine for an AI picture, which is drawn again for the print", () => expect(printedDpi(img({ drawn: true }), layout)).toBe(300))
  it("counts on that for the eight largest on a side only", () => {
    const side: FabricImage[] = []
    const canvas = { getObjects: () => [...side] }
    for (let i = 0; i < 9; i++) side.push(img({ drawn: true, type: "image", visible: true, width: 100 + i, height: 100, scaleY: 0.4, canvas }))
    expect(side.map((i) => printedDpi(i, layout))).toEqual([150, ...Array(8).fill(300)])
    side[8].visible = false
    expect(printedDpi(side[0], layout)).toBe(300)
  })
  it("does not limit a vector", () => expect(printedDpi(img({ vector: true }), layout)).toBeNull())
})
