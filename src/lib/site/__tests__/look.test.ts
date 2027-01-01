import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { contrastRatio } from "@/lib/print/contrast"
import { DEFAULT_COLORS } from "../colors"
import { CAPTION, posterLines } from "../fit-text"
import { cssVariables, paletteOf } from "../palette"
import type { BrandColors } from "../types"

describe("the palette", () => {
  it("is that of globals.css for the usual colours", () => {
    const css = readFileSync(path.resolve(__dirname, "../../../app/globals.css"), "utf8")
    const valueOf = (name: string): string | undefined => {
      const value = new RegExp(`^  ${name}: ([^;]+);`, "m").exec(css)?.[1]
      const other = /^var\((--[\w-]+)\)$/.exec(value ?? "")?.[1]
      return other ? valueOf(other) : value
    }
    for (const [name, value] of Object.entries(cssVariables(DEFAULT_COLORS))) expect(value, name).toBe(valueOf(name))
  })

  const shops: [string, Partial<BrandColors>][] = [
    ["navy", { ink: "#101840", accent: "#1f3bd6", leaf: "#0b5d3b", sun: "#ffe08a", background: "#ffffff" }],
    ["night", { ink: "#f5f0e6", accent: "#ff6a3d", leaf: "#2dd4a7", sun: "#f2c14e", background: "#14161c" }],
    ["pale", { ink: "#cccccc", accent: "#fff5f9", leaf: "#eafff6", sun: "#ffffff", background: "#ffffff" }],
    ["all one grey", { ink: "#808080", accent: "#808080", leaf: "#808080", sun: "#808080", background: "#808080" }],
  ]
  it.each(shops)("can be read whatever the shop chose: %s", (_name, colors) => {
    const p = paletteOf({ ...DEFAULT_COLORS, ...colors })
    for (const [words, ground] of [[p.ink, p.background], [p.ink, p.paper], [p.paper, p.ink], [p.onAccent, p.accent], [p.onLeaf, p.leaf], [p.onSun, p.sun], [p.ink2, p.background], [p.select, p.paper]]) {
      expect(contrastRatio(words, ground), `${words} on ${ground}`).toBeGreaterThanOrEqual(4)
    }
  })
})

describe("the poster", () => {
  it("breaks where the words can be largest, or where the shop broke them", () => {
    expect(posterLines("Nói bằng áo")).toEqual({ lines: ["Nói", "bằng áo"], letters: 7 })
    expect(posterLines("Xưởng in áo thun\nQuận Bình Thạnh").lines).toHaveLength(2)
    expect(posterLines("Mặc điều bạn nghĩ, nghĩ điều bạn mặc").lines.length).toBeGreaterThan(2)
    expect(posterLines("Soi file", CAPTION).lines).toEqual(["Soi file"])
    expect(posterLines("Kiểm tra thiết kế thật kỹ", CAPTION).lines).toHaveLength(2)
    expect(posterLines("").lines).toEqual([""])
  })
})
