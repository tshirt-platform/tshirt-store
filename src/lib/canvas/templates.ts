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
  maxHeight?: number
  angle?: number
}

export type DesignTemplate = { id: string; name: string } & (
  | { kind: "picture"; src: string; thumb: string }
  | { kind: "text"; lines: TemplateLine[] }
)

const picture = (id: string, name: string): DesignTemplate => ({
  id,
  name,
  kind: "picture",
  src: `/images/template/${id}.webp`,
  thumb: `/images/template/${id}-thumb.webp`,
})

const [CREAM, NIGHT, PINK, SUN, RED] = ["#F6EAD2", "#141414", "#FF5FA8", "#FFC917", "#E4372B"]
const STANDBY = [SUN, "#FFFFFF", NIGHT, PINK, "#1D4F91"]
/** A shadow or a band only has to be told apart; words have to be read */
const VISIBLE = 1.8

/** The colour itself where it shows up, or the best of a few others */
function showing(wanted: string, against: string[], least: number): string {
  const worst = (c: string) => Math.min(...against.map((a) => contrastRatio(c, a)))
  if (worst(wanted) >= least) return wanted
  return STANDBY.reduce((best, c) => (worst(c) > worst(best) ? c : best))
}

/** The colours of a line on this cloth, changed where they would vanish */
export function inksFor(line: TemplateLine, fabric: GarmentColor): LetteringInks {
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
  return lines.map((l) => ({ ...l, width: l.width * k, y: l.y * k + down, ...(l.maxHeight ? { maxHeight: l.maxHeight * k } : {}) }))
}

/** A picture is placed no wider than it prints sharp, so small files make small prints */
export const TEMPLATES: DesignTemplate[] = [
  {
    id: "team",
    name: "Áo đội",
    kind: "text",
    lines: [
      { text: "12A", font: "Áp phích", color: "ink", outline: "paper", block: SUN, width: 430, y: 452 },
      { text: "ĐỘI BÓNG", font: "Áp phích", color: "ink", curve: 42, spacing: 40, width: 690, y: 200 },
      { text: "MÙA GIẢI 2026", font: "Áp phích", color: NIGHT, band: SUN, spacing: 110, width: 480, y: 660 },
    ],
  },
  {
    id: "name-number",
    name: "Tên và số",
    kind: "text",
    lines: [
      { text: "MINH", font: "Khuôn", color: "ink", curve: 26, spacing: 90, width: 540, y: 165 },
      { text: "07", font: "Khuôn", color: "ink", outline: "paper", block: RED, width: 560, y: 440 },
    ],
  },
  {
    id: "group",
    name: "Nhóm bạn",
    kind: "text",
    lines: [
      { text: "CHI NHÁNH QUẬN 3", font: "Áp phích", color: NIGHT, band: PINK, curve: 12, spacing: 110, width: 640, y: 384, angle: -7, worn: true },
      { text: "Hội ăn khuya", font: "Bảng hiệu", color: CREAM, outline: NIGHT, block: PINK, width: 740, y: 235, angle: -7, worn: true },
    ],
  },
  {
    id: "shout",
    name: "Nói to",
    kind: "text",
    lines: [
      { text: "ĐANG", font: "Khối", color: SUN, outline: NIGHT, block: RED, width: 500, y: 175 },
      { text: "BẬN", font: "Khối", color: SUN, outline: NIGHT, block: RED, width: 500, y: 378 },
      { text: "NGỦ", font: "Khối", color: SUN, outline: NIGHT, block: RED, width: 500, y: 618 },
    ],
  },
  picture("t5", "Gấu graffiti"),
  picture("t4", "Gấu Bear Brand"),
  picture("t1", "Thỏ bông"),
]
