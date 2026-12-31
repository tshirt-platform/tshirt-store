import { BLOCK, fontOf, layLetters, OUTLINE, type Glyph, type Layout, type LetteringShape } from "./lettering-layout"

/** Colours of the parts; an empty one leaves that part out */
export interface LetteringInks {
  fill: string
  outline: string
  block: string
  band: string
}

export interface LetteringLook extends Omit<LetteringShape, "outlined" | "blocked" | "banded">, LetteringInks {
  /** Printed as if washed many times. It is really printed that way */
  worn: boolean
}

/** What a lettering has on top of plain text; also the names it is saved under */
export const STYLE_PROPS = ["curve", "outline", "block", "band", "worn"] as const
export type LetteringStyle = Pick<LetteringLook, (typeof STYLE_PROPS)[number]> & { spacing: number }

export const shapeOf = (look: LetteringLook): LetteringShape => ({
  ...look,
  outlined: look.outline !== "",
  blocked: look.block !== "",
  banded: look.band !== "",
})

type Draw = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number) => void

function letters(ctx: CanvasRenderingContext2D, glyphs: Glyph[], draw: Draw): void {
  for (const { text, x, y, angle } of glyphs) {
    if (!angle) {
      draw(ctx, text, x, y)
      continue
    }
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    draw(ctx, text, 0, 0)
    ctx.restore()
  }
}

/** The same row of numbers every time, or the wear would differ between the screen and the print */
function dice(seed: number): () => number {
  let n = seed
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

const SPECKS_PER_SQUARE_EM = 34
const SPECK = [0.004, 0.017] // ems: well under the gap between two letters, or they would run together

/** Flakes of missing ink. The canvas must hold nothing but these letters */
function wear(ctx: CanvasRenderingContext2D, { left, top, width, height }: Layout, size: number): void {
  const roll = dice(7)
  const count = Math.min(6000, Math.round(((width * height) / size ** 2) * SPECKS_PER_SQUARE_EM))
  ctx.globalCompositeOperation = "destination-out"
  ctx.fillStyle = "#000"
  ctx.beginPath()
  for (let i = 0; i < count; i++) {
    const [x, y] = [left + roll() * width, top + roll() * height]
    const radius = (SPECK[0] + (SPECK[1] - SPECK[0]) * roll() ** 3) * size
    const [turn, corners] = [roll() * 6.28, 5 + Math.floor(roll() * 3)]
    for (let k = 0; k <= corners; k++) {
      const a = turn + (k / corners) * 6.2832
      const r = radius * (k === corners ? 1 : 0.55 + 0.9 * roll())
      if (k === 0) ctx.moveTo(x + r * Math.cos(a), y + r * Math.sin(a))
      else if (k < corners) ctx.lineTo(x + r * Math.cos(a) * 1.3, y + r * Math.sin(a))
    }
    ctx.closePath()
  }
  ctx.fill()
}

/** Draws around the middle of the letters' box */
export function paintLetters(ctx: CanvasRenderingContext2D, look: LetteringLook, layout: Layout = layLetters(ctx, shapeOf(look))): void {
  const { size } = look
  ctx.save()
  ctx.translate(-layout.left - layout.width / 2, -layout.top - layout.height / 2)
  ctx.font = fontOf(look)
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
  ctx.lineJoin = "round"
  ctx.lineWidth = 2 * OUTLINE * size
  const solid: Draw = (c, text, x, y) => {
    if (look.outline) c.strokeText(text, x, y)
    c.fillText(text, x, y)
  }

  if (layout.band.length) {
    ctx.fillStyle = look.band
    ctx.beginPath()
    layout.band.forEach(([x, y]) => ctx.lineTo(x, y))
    ctx.closePath()
    ctx.fill()
  }
  if (look.block) {
    ctx.fillStyle = ctx.strokeStyle = look.block
    const steps = 9
    for (let i = steps; i > 0; i--) {
      ctx.save()
      ctx.translate((BLOCK[0] * size * i) / steps, (BLOCK[1] * size * i) / steps)
      letters(ctx, layout.glyphs, solid)
      ctx.restore()
    }
  }
  if (look.outline) {
    ctx.strokeStyle = look.outline
    letters(ctx, layout.glyphs, (c, text, x, y) => c.strokeText(text, x, y))
  }
  ctx.fillStyle = look.fill
  letters(ctx, layout.glyphs, (c, text, x, y) => c.fillText(text, x, y))
  if (look.worn) wear(ctx, layout, size)
  ctx.restore()
}
