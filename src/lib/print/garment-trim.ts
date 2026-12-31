import type { GarmentDrawing, ShirtType } from "@tshirt-platform/shared"

export interface TrimLine {
  d: string
  width: number
  opacity: number
  dash?: string
  soft?: boolean
}

export interface Trim {
  lines: TrimLine[]
  hollows: string[]
  details: string
}

type Point = [number, number]
const numbers = (d: string): number[] => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
const between = ([ax, ay]: Point, [bx, by]: Point, t: number): Point => [ax + (bx - ax) * t, ay + (by - ay) * t]
const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`
const segment = (a: Point, b: Point) => `M${at(a)}L${at(b)}`
const STITCH = "5 3.5"

const seam = (d: string): TrimLine[] => [{ d, width: 1.8, opacity: 0.5 }, { d, width: 5, opacity: 0.22, soft: true }]
const stitches = (d: string): TrimLine => ({ d, width: 1.3, opacity: 0.4, dash: STITCH })

/** Knitted ribs across a band, given by its two long edges */
function ribs(top: [Point, Point], bottom: [Point, Point]): TrimLine {
  const length = Math.hypot(top[1][0] - top[0][0], top[1][1] - top[0][1])
  const count = Math.round(length / 7)
  let d = ""
  for (let i = 1; i < count; i++) d += segment(between(top[0], top[1], i / count), between(bottom[0], bottom[1], i / count))
  return { d, width: 1.6, opacity: 0.2 }
}

/** The end of a sleeve: a stitched hem, or a knitted cuff on long ones. Sleeves start "M shoulder L outer L inner L armpit" */
function sleeveEnd(path: string, depth: number, ribbed: boolean): TrimLine[] {
  const [sx, sy, ox, oy, ix, iy, ax, ay] = numbers(path)
  const [shoulder, outer, inner, armpit]: Point[] = [[sx, sy], [ox, oy], [ix, iy], [ax, ay]]
  const up = (from: Point, to: Point) => between(from, to, depth / Math.hypot(to[0] - from[0], to[1] - from[1]))
  const edge: [Point, Point] = [up(outer, shoulder), up(inner, armpit)]
  return ribbed ? [...seam(segment(...edge)), ribs(edge, [outer, inner])] : [stitches(segment(...edge))]
}

function hem({ bounds }: GarmentDrawing, half: number, depth: number, ribbed: boolean): TrimLine[] {
  const bottom = bounds.top + bounds.height
  const edge: [Point, Point] = [[-half, bottom - depth], [half, bottom - depth]]
  if (!ribbed) return [stitches(segment(...edge)), stitches(`M${at([-half, bottom - depth + 5])}H${half}`)]
  return [ribs(edge, [[-half, bottom], [half, bottom]])]
}

/** Seams, hems, cuffs and buttons: what tells one kind of garment from another */
export function drawTrim(type: ShirtType, drawing: GarmentDrawing): Trim {
  const { cloth, seams } = drawing
  const lines = seams.flatMap(seam)
  if (type === "tote") {
    const [half, grip] = [drawing.bounds.width / 2, drawing.bounds.width * 0.2]
    const patch = (x: number) => `M${x - 11} 4h22v32h-22ZM${x - 11} 4l22 32M${x + 11} 4l-22 32`
    return { lines: [...lines, ...[-grip, grip].map((x) => stitches(patch(x))), stitches(`M${-half} 30H${half}`)], hollows: [], details: "" }
  }
  if (type === "other") {
    const { left, top, width, height } = drawing.bounds
    return { lines: [stitches(`M${left + 14} ${top + 14}h${width - 28}v${height - 28}h${28 - width}Z`)], hollows: [], details: "" }
  }
  const half = numbers(cloth[1])[6]
  const ribbed = type === "hoodie"
  const long = ribbed || type === "longsleeve"
  lines.push(...sleeveEnd(cloth[0], long ? 60 : 24, long), ...sleeveEnd(cloth[1], long ? 60 : 24, long), ...hem(drawing, half, ribbed ? 60 : 22, ribbed))

  const front = seams.some((d) => d.endsWith("Z"))
  if (ribbed && front) {
    const [, base] = numbers(seams[0])
    const cord = (s: 1 | -1) => `M${s * 26} ${base - 8}C${s * 30} ${base + 22} ${s * 22} ${base + 44} ${s * 29} ${base + 74}`
    const cords = [cord(-1), cord(1)].map((d) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="8.5" stroke-linecap="round" transform="translate(1 2)"/><path d="${d}" fill="none" stroke="#f3f1ea" stroke-width="6" stroke-linecap="round"/>`)
    return { lines, hollows: [seams[0]], details: cords.join("") }
  }
  if (type === "polo" && seams.length > 0) {
    const [, top] = numbers(seams[0])
    const button = (y: number) => `<circle cy="${y}" r="5.6" fill="#000" fill-opacity=".3" cx="1"/><circle cy="${y - 1}" r="5" fill="#f3f1ea"/><path d="M-1.5 ${y - 1}h3" stroke="#777" stroke-width="1.2"/>`
    return { lines, hollows: [], details: [30, 75, 120].map((d) => button(top + d)).join("") }
  }
  return { lines, hollows: [], details: "" }
}
