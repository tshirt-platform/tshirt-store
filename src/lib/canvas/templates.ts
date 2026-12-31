import type { GarmentColor } from "@tshirt-platform/shared"
import { contrastRatio, inkOn, MIN_TEXT_CONTRAST } from "@/lib/print/contrast"
import { TALL } from "@/lib/design/words"
import type { LetteringInks } from "./lettering-paint"

/**
 * One piece of a lock-up. The pieces of a template are drawn to sit in each other: lines of different
 * sizes, one arched over the next, a band that carries the small print. Loose lines of plain text under
 * one another look typed onto a shirt, not designed for it.
 */
export interface TemplateLine {
  text: string
  /** Label of one of DESIGN_FONTS */
  font: string
  /** A colour. "ink" is white on dark shirts and black on light ones, "paper" the other way round */
  color: string
  outline?: string
  block?: string
  band?: string
  curve?: number
  spacing?: number
  worn?: boolean
  /** Scene units; the print area is 800 wide and 1143 high */
  width: number
  /** The middle. Designs start some 5 cm under the collar, where chest prints sit */
  y: number
  /** How far right of the middle */
  x?: number
  /** Short words are not blown up past this height */
  maxHeight?: number
  angle?: number
}

/** A ready-made design of the shop. The admin page "Mẫu thiết kế" in tshirt-backend edits them */
export type DesignTemplate = {
  id: string
  name: string
  /** Name of the cloth colour it looks best on */
  cloth: string
} & ({ kind: "picture"; src: string; thumb: string } | { kind: "text"; lines: TemplateLine[] })

const NIGHT = "#141414"
const STANDBY = ["#FFC917", "#FFFFFF", NIGHT, "#FF5FA8", "#1D4F91"]
/** A shadow or a band only has to be told apart; words have to be read */
const VISIBLE = 1.8

/** The colour itself where it shows up, or the best of a few others */
function showing(wanted: string, against: string[], least: number): string {
  const worst = (c: string) => Math.min(...against.map((a) => contrastRatio(c, a)))
  if (worst(wanted) >= least) return wanted
  return STANDBY.reduce((best, c) => (worst(c) > worst(best) ? c : best))
}

/** The colours of a line on this cloth, changed where they would vanish */
export function inksFor(line: TemplateLine, fabric: Pick<GarmentColor, "hex" | "is_dark">): LetteringInks {
  const ink = inkOn(fabric).hex
  const real = (c = "") => (c === "ink" ? ink : c === "paper" ? (fabric.is_dark ? NIGHT : "#FFFFFF") : c)
  const band = line.band && showing(real(line.band), [fabric.hex], VISIBLE)
  const outline = real(line.outline)
  const fill = showing(real(line.color), [band || outline || fabric.hex], MIN_TEXT_CONTRAST)
  const block = line.block && showing(real(line.block), [fabric.hex, outline || fill], VISIBLE)
  return { fill, outline, block: block ?? "", band: band ?? "" }
}

/** Templates are drawn for the top 800 x 800 units of a chest print */
const DRAWN_HEIGHT = 800

/** The lines of a template as they fit this frame: smaller on a wide one, and in the middle of it */
export function fitLines(lines: TemplateLine[], { width, height }: { width: number; height: number }): TemplateLine[] {
  if (height >= TALL * width) return lines
  const k = Math.min(1, height / DRAWN_HEIGHT)
  const down = (height - DRAWN_HEIGHT * k) / 2
  return lines.map((l) => ({ ...l, width: l.width * k, y: l.y * k + down, ...(l.x ? { x: l.x * k } : {}), ...(l.maxHeight ? { maxHeight: l.maxHeight * k } : {}) }))
}
