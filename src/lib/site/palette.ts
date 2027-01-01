import { mixHex } from "@/lib/mockup/color"
import { contrastRatio } from "@/lib/print/contrast"
import { DEFAULT_COLORS } from "./colors"
import type { BrandColors } from "./types"

const READABLE = 4.5
const best = (on: string, ...choices: string[]): string => choices.reduce((a, b) => (contrastRatio(b, on) > contrastRatio(a, on) ? b : a))

/** Mixes as much of `into` into `color` as can be done with the result still readable on `on` */
function softened(color: string, into: string, share: number, on: string): string {
  for (let s = share; s > 0; s -= 0.05) {
    const soft = mixHex(color, into, s)
    if (contrastRatio(soft, on) >= READABLE) return soft
  }
  return color
}

/** All the colours of the site, worked out from the five a shop chooses. With the default five: exactly those of globals.css */
export function paletteOf(chosen: BrandColors) {
  const { accent, leaf, sun, background } = chosen
  // Words that cannot be read on the page are nobody's brand
  const ink = contrastRatio(chosen.ink, background) >= READABLE ? chosen.ink : best(background, "#111111", "#ffffff")
  const dark = contrastRatio(background, "#ffffff") > contrastRatio(background, "#000000")
  const usual = ink === DEFAULT_COLORS.ink && background === DEFAULT_COLORS.background
  const usualAccent = accent === DEFAULT_COLORS.accent
  /** What cards are made of; words on ink have this colour too */
  const paper = dark ? mixHex(background, "#ffffff", 0.08) : "#ffffff"
  const wordsOn = (color: string) => (contrastRatio(ink, color) >= READABLE ? ink : best(color, ink, paper, "#111111", "#ffffff"))
  let select = usualAccent ? "#d1106b" : accent
  for (let i = 0; i < 20 && contrastRatio(select, paper) < READABLE; i++) select = mixHex(select, dark ? "#ffffff" : "#000000", 0.12)
  return {
    dark,
    ink,
    accent,
    leaf,
    sun,
    background,
    paper,
    /** A pressed or pointed-at button of ink */
    deep: dark ? "#ffffff" : "#000000",
    ink2: usual ? "#3d5c54" : softened(ink, background, 0.3, background),
    line: usual ? "#b9c7c2" : mixHex(ink, background, 0.72),
    stage: usual ? "#dfe6e3" : mixHex(ink, background, 0.9),
    soft: usual ? "#e6ecea" : mixHex(ink, background, 0.93),
    select,
    danger: dark ? "#ff8f86" : "#b3170f",
    /** Lines and words on a light shirt, which stays light on a dark site */
    shade: dark ? (contrastRatio(background, "#ffffff") >= 7 ? background : "#111111") : ink,
    onAccent: wordsOn(accent),
    /** The second pass of ink behind the poster's words */
    echo: contrastRatio(wordsOn(accent), sun) >= 2 ? sun : ink,
    onLeaf: wordsOn(leaf),
    onSun: wordsOn(sun),
  }
}
export type Palette = ReturnType<typeof paletteOf>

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
export const readableOn = (ground: string, ink: string): string => (contrastRatio(ink, ground) >= 3 ? ink : best(ground, "#111111", "#ffffff"))
