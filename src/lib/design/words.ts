import type { EditorLayout } from "@/lib/print/editor-layout"

export const MAX_WORDS_LENGTH = 30

/** Where a visitor's own words go on the chest, in scene units. The editor opens with the same */
export const WORDS_BOX = { width: 620, maxHeight: 620, top: 60 }
const LINE_HEIGHT = 1.05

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
export function drawWords(text: string, ink: string, family: string, layout: EditorLayout): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(layout.width)
  canvas.height = Math.round(layout.height)
  const ctx = canvas.getContext("2d")
  const lines = stackWords(text).split("\n")
  if (!ctx || !lines[0]) return canvas
  const setSize = (px: number) => (ctx.font = `850 ${px}px ${family}`)
  setSize(100)
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width))
  const size = Math.min((WORDS_BOX.width / widest) * 100, WORDS_BOX.maxHeight / (lines.length * LINE_HEIGHT))
  setSize(size)
  ctx.fillStyle = ink
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, WORDS_BOX.top + size * LINE_HEIGHT * (i + 0.5)))
  return canvas
}
