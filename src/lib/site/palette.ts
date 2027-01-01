import { DEFAULT_COLORS } from "./colors"
import { deriveColors, wordsOn, type DerivedColors } from "./derive-colors"
import type { BrandColors } from "./types"

/** Chosen by hand for the usual ink and background, and for the usual accent on them */
const USUAL: Partial<DerivedColors> = { ink2: "#3d5c54", line: "#b9c7c2", stage: "#dfe6e3", soft: "#e6ecea" }
const USUAL_SELECT = "#d1106b"

/** All the colours of the site, worked out from the five a shop chooses. With the default five: exactly those of globals.css */
export function paletteOf(chosen: BrandColors): DerivedColors {
  const derived = deriveColors(chosen)
  const { ink, background, accent } = DEFAULT_COLORS
  if (chosen.ink !== ink || chosen.background !== background) return derived
  return { ...derived, ...USUAL, select: chosen.accent === accent ? USUAL_SELECT : derived.select }
}
export type Palette = DerivedColors

/** Which variable of globals.css holds which colour */
const VARIABLES = {
  ink: "--ink",
  ink2: "--ink-2",
  line: "--line",
  accent: "--pink",
  leaf: "--leaf",
  sun: "--sun",
  stage: "--stage",
  select: "--select",
  background: "--background",
  paper: "--paper",
  deep: "--deep",
  soft: "--soft",
  danger: "--destructive",
  shade: "--shade",
  echo: "--echo",
  onAccent: "--on-pink",
  onLeaf: "--on-leaf",
  onSun: "--on-sun",
  leafSoft: "--leaf-soft",
  sunSoft: "--sun-soft",
} as const satisfies Partial<Record<keyof Palette, `--${string}`>>

/** For the style of <html>, so that the first paint has them. Only hex colours get here: the schema refuses all else */
export function cssVariables(colors: BrandColors): Record<`--${string}`, string> {
  const palette = paletteOf(colors)
  return Object.fromEntries(Object.entries(VARIABLES).map(([name, variable]) => [variable, palette[name as keyof typeof VARIABLES]]))
}

const STANDARD = paletteOf(DEFAULT_COLORS)

/** A colour of this page for what cannot read CSS variables: canvas and WebGL. Only to be asked in the browser */
export function brandColor(name: keyof typeof VARIABLES): string {
  if (typeof document === "undefined") return STANDARD[name]
  const value = getComputedStyle(document.documentElement).getPropertyValue(VARIABLES[name]).trim()
  return /^#[0-9a-f]{6}$/i.test(value) ? value : STANDARD[name]
}

/** Ink, or what reads better, on a ground that changes while it is looked at */
export const readableOn = (ground: string, ink: string): string => wordsOn(ground, ink)
