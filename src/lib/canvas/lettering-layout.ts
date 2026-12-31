/** How words are drawn, apart from their colours. Lengths are in ems, so they grow with the letters */
export interface LetteringShape {
  text: string
  family: string
  weight: number | string
  size: number
  align: string
  lineHeight: number
  /** Extra room between letters, thousandths of an em */
  spacing: number
  /** -100 (a smile) to 100 (an arch) */
  curve: number
  outlined: boolean
  blocked: boolean
  banded: boolean
}

/** One run of letters: a whole line when it is straight, a single letter when it is not */
export interface Glyph {
  text: string
  x: number
  y: number
  angle: number
}

export interface Layout {
  glyphs: Glyph[]
  /** The shape behind the words, corner by corner; empty without one */
  band: [number, number][]
  left: number
  top: number
  width: number
  height: number
}

export const OUTLINE = 0.045
/** Where the block shadow ends */
export const BLOCK: [number, number] = [0.05, 0.065]
const FULL_TURN = 1.9 // radians a line spans at a curve of 100
const TIGHTEST = 1.8 // ems: letters on a smaller circle than this run into each other
const BAND_PAD: [number, number] = [0.34, 0.2]
const BAND_STEPS = 32
/** Fabric's own ratio between the size of a font and the height of a line */
const LINE = 1.13

export type Pen = Pick<CanvasRenderingContext2D, "measureText" | "font">

export const fontOf = ({ weight, size, family }: Pick<LetteringShape, "weight" | "size" | "family">) =>
  `${weight} ${size}px "${family}"`

interface Line {
  text: string
  width: number
  ascent: number
  descent: number
  letters: { text: string; x: number; width: number }[]
}

/** What a reader sees as one sign: a flag or a family emoji is several characters */
const signs = (text: string): string[] =>
  "Segmenter" in Intl
    ? Array.from(new Intl.Segmenter("vi", { granularity: "grapheme" }).segment(text), (s) => s.segment)
    : Array.from(text)

/** Letter by letter only when they are placed one by one; a straight line is measured whole */
function measure(pen: Pen, text: string, gap: number, apart: boolean): Line {
  const letters: Line["letters"] = []
  let before = ""
  let from = 0
  // Measured as a growing word, so the pairs keep their kerning
  const whole = text.normalize("NFC")
  for (const letter of apart ? signs(whole) : whole ? [whole] : []) {
    before += letter
    const to = pen.measureText(before).width
    letters.push({ text: letter, x: from + gap * letters.length, width: to - from })
    from = to
  }
  const box = pen.measureText(text || " ")
  return {
    text: whole,
    letters,
    width: from + gap * Math.max(0, letters.length - 1),
    ascent: box.actualBoundingBoxAscent,
    descent: box.actualBoundingBoxDescent,
  }
}

/** Puts every letter in place, and finds the box of all the ink */
export function layLetters(pen: Pen, shape: LetteringShape): Layout {
  pen.font = fontOf(shape)
  const { size } = shape
  const gap = (shape.spacing / 1000) * size
  const lines = shape.text.split("\n").map((l) => measure(pen, l, gap, shape.curve !== 0 || gap !== 0))
  const width = Math.max(size * 0.2, ...lines.map((l) => l.width))
  const pitch = size * shape.lineHeight * LINE
  const first = lines[0]
  const last = lines[lines.length - 1]
  const [inkTop, inkBottom] = [-first.ascent, (lines.length - 1) * pitch + last.descent]
  const middle = (inkTop + inkBottom) / 2

  // Lines lie on circles around one centre, each spaced along its own, so that none is squeezed
  const across = (last.descent - first.ascent) / 2
  const middleOf = (i: number) => i * pitch - middle + across
  const up = Math.sign(shape.curve)
  const tightest = Math.max(...lines.map((l, i) => up * middleOf(i) + Math.max(TIGHTEST * size, l.width / FULL_TURN)))
  const radius = up ? tightest / (shape.curve / 100) : 0
  const bend = (angle: number, y: number): [number, number] => [
    (radius - y) * Math.sin(angle),
    radius - (radius - y) * Math.cos(angle),
  ]

  const points: [number, number][] = []
  const glyphs: Glyph[] = []
  lines.forEach((line, i) => {
    const y = i * pitch - middle
    const spare = shape.align === "left" ? 0 : shape.align === "right" ? width - line.width : (width - line.width) / 2
    const start = spare - width / 2
    const own = radius - middleOf(i)
    const put = (x: number, at: number) => (radius ? bend(x / own, at) : ([x, at] as [number, number]))
    if (!line.letters.length) return
    if (!radius && !gap) glyphs.push({ text: line.text, x: start, y, angle: 0 })
    for (const letter of line.letters) {
      const [from, to] = [start + letter.x, start + letter.x + letter.width]
      for (const x of [from, (from + to) / 2, to]) points.push(put(x, y - line.ascent), put(x, y + line.descent))
      if (!radius && !gap) continue
      const centre = (from + to) / 2
      const angle = radius ? centre / own : 0
      const [cx, cy] = put(centre, y)
      glyphs.push({ text: letter.text, x: cx - (letter.width / 2) * Math.cos(angle), y: cy - (letter.width / 2) * Math.sin(angle), angle })
    }
  })
  if (!points.length) points.push([-width / 2, -size / 2], [width / 2, size / 2])

  const rim = shape.outlined ? OUTLINE * size : 0
  const [dx, dy] = shape.blocked ? BLOCK.map((v) => v * size) : [0, 0]
  const band: [number, number][] = []
  if (shape.banded) {
    const [px, py] = BAND_PAD.map((v) => v * size)
    const [upper, lower] = [inkTop - middle - py - rim, inkBottom - middle + py + rim + dy]
    const turn = radius && Math.max(...lines.map((l, i) => Math.abs(l.width / 2 / (radius - middleOf(i))))) + px / Math.abs(radius)
    const edge = (i: number, y: number): [number, number] => {
      const side = (2 * i) / BAND_STEPS - 1
      return radius ? bend(side * turn, y) : [side * (width / 2 + px), y]
    }
    for (let i = 0; i <= BAND_STEPS; i++) band.push(edge(i, upper))
    for (let i = BAND_STEPS; i >= 0; i--) band.push(edge(i, lower))
  }
  const xs = [...points.flatMap(([x]) => [x - rim, x + rim + dx]), ...band.map(([x]) => x)]
  const ys = [...points.flatMap(([, y]) => [y - rim, y + rim + dy]), ...band.map(([, y]) => y)]
  const [left, top] = [Math.min(...xs), Math.min(...ys)]
  return { glyphs, band, left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top }
}
