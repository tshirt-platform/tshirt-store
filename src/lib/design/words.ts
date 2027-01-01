import type { EditorLayout } from "@/lib/print/editor-layout"

export const MAX_WORDS_LENGTH = 30

/** A frame this much taller than wide is a chest print, which hangs from the top. Others are filled from their middle */
export const TALL = 1.2

/** Where a visitor's own words go on the chest, in scene units. The editor opens with the same */
export function wordsBox({ width, height }: Pick<EditorLayout, "width" | "height">) {
  const maxHeight = Math.min(620, height * 0.86)
  const top = height >= TALL * width ? 60 : null
  return { width: 620, maxHeight, topFor: (used: number) => top ?? (height - used) / 2 }
}

export interface WordsFont {
  family: string
  weight: number
  /** From one line to the next, for a letter size of 1. Accents on capitals need more of it in some fonts */
  lineHeight: number
}

/** Breaks a sentence into short lines of about the same length, so it can be set big */
export function stackWords(text: string): string {
  const words = text.trim().slice(0, MAX_WORDS_LENGTH).toUpperCase().split(/\s+/).filter(Boolean)
  const target = Math.max(7, Math.ceil(Math.sqrt(words.join(" ").length * 3)))
  const lines: string[] = []
  for (const word of words) {
    const last = lines.at(-1)
    if (last !== undefined && last.length + word.length < target) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines.join("\n")
}

/** The words as they will be printed, on a sheet the shape of the print area. The font must be loaded */
export function drawWords(text: string, ink: string, { family, weight, lineHeight }: WordsFont, layout: EditorLayout): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(layout.width)
  canvas.height = Math.round(layout.height)
  const ctx = canvas.getContext("2d")
  const lines = stackWords(text).split("\n")
  if (!ctx || !lines[0]) return canvas
  const setSize = (px: number) => (ctx.font = `${weight} ${px}px ${family}`)
  setSize(100)
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width))
  const box = wordsBox(layout)
  const size = Math.min((box.width / widest) * 100, box.maxHeight / (lines.length * lineHeight))
  setSize(size)
  ctx.fillStyle = ink
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  const top = box.topFor(lines.length * size * lineHeight)
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, top + size * lineHeight * (i + 0.5)))
  return canvas
}
