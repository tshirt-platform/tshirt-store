import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { contrastRatio } from "@/lib/print/contrast"
import { DEFAULT_COLORS } from "../colors"
import { readingPairs } from "../derive-colors"
import { CAPTION, posterLines } from "../fit-text"
import { cssVariables, paletteOf } from "../palette"
import type { BrandColors } from "../types"
import shared from "./derive-colors.json"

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

  const unreadable = (colors: BrandColors) => {
    const all = paletteOf(colors)
    return readingPairs()
      .map(([words, ground]) => ({ pair: `${words} on ${ground}`, ratio: contrastRatio(String(all[words]), String(all[ground])) }))
      .filter(({ ratio }) => ratio < 4.5)
  }

  it("can be read with the usual colours", () => expect(unreadable(DEFAULT_COLORS)).toEqual([]))
  it.each(shared.middling)("gives a middling ground %s one side, light or dark", (background) => {
    expect(unreadable({ ...DEFAULT_COLORS, background })).toEqual([])
    expect(unreadable({ ...DEFAULT_COLORS, ink: "#ffffff", background })).toEqual([])
  })

  it("can be read whatever the shop chose", () => {
    const levels = [0, 51, 102, 119, 136, 153, 204, 255].map((v) => v.toString(16).padStart(2, "0"))
    const every = levels.flatMap((r) => levels.flatMap((g) => levels.map((b) => `#${r}${g}${b}`)))
    const bad: string[] = []
    for (const color of every) {
      for (const ink of [DEFAULT_COLORS.ink, "#ffffff", "#767676", "#ffd0e0"]) {
        const shops = [{ ...DEFAULT_COLORS, ink, background: color }, { ...DEFAULT_COLORS, ink, accent: color, leaf: color, sun: color }, { ink, accent: color, leaf: color, sun: color, background: color }]
        for (const shop of shops) for (const { pair, ratio } of unreadable(shop)) bad.push(`${JSON.stringify(shop)}: ${pair} ${ratio}`)
      }
    }
    expect(bad.slice(0, 5)).toEqual([])
  })

  it("is worked out by the same file as in tshirt-backend (if it changed: copy it and derive-colors.json there)", () => {
    expect(createHash("sha256").update(readFileSync(path.resolve(__dirname, "../derive-colors.ts"))).digest("hex")).toBe(shared.hash)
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
