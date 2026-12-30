import type { Mockup } from "./types"

export type Mesh = Mockup["mesh"]

/** Value of a lookup texel the print does not reach */
export const NOWHERE = -9
export const LOOKUP_WIDTH = 300
/** The lookup goes a little past the print, so its rim can be drawn smoothly */
const MARGIN = 0.1
const COLS = 28
const ROWS = 40

type Vec = [number, number]

const across = (t: number) => [(1 - t) * (1 - 2 * t), 4 * t * (1 - t), t * (2 * t - 1)]
const down = (t: number) => {
  const [a, b, c, d] = [t, t - 1 / 3, t - 2 / 3, t - 1]
  return [-4.5 * b * c * d, 13.5 * a * c * d, -13.5 * a * b * d, 4.5 * a * b * c]
}

/** Where the print's point (u, v), 0..1, lies on the photo, in thousandths of its width */
export function pointAt(mesh: Mesh, u: number, v: number): Vec {
  const [cols, rows] = [across(u), down(v)]
  const at = (axis: 0 | 1) =>
    mesh.reduce((sum, row, r) => sum + rows[r] * row.reduce((s, p, c) => s + cols[c] * p[axis], 0), 0)
  return [at(0), at(1)]
}

export interface Lookup {
  width: number
  height: number
  /** u, v of the print for every texel of the photo */
  data: Float32Array
}

interface Corner {
  x: number
  y: number
  u: number
  v: number
}

function fillTriangle(out: Lookup, a: Corner, b: Corner, c: Corner): void {
  const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
  if (area === 0) return
  const from = (...v: number[]) => Math.max(0, Math.floor(Math.min(...v) - 1))
  const to = (limit: number, ...v: number[]) => Math.min(limit - 1, Math.ceil(Math.max(...v)))
  for (let y = from(a.y, b.y, c.y); y <= to(out.height, a.y, b.y, c.y); y++) {
    for (let x = from(a.x, b.x, c.x); x <= to(out.width, a.x, b.x, c.x); x++) {
      const [px, py] = [x + 0.5 - a.x, y + 0.5 - a.y]
      const s = (px * (c.y - a.y) - (c.x - a.x) * py) / area
      const t = ((b.x - a.x) * py - px * (b.y - a.y)) / area
      if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue
      const at = (y * out.width + x) * 2
      out.data[at] = a.u + (b.u - a.u) * s + (c.u - a.u) * t
      out.data[at + 1] = a.v + (b.v - a.v) * s + (c.v - a.v) * t
    }
  }
}

/** The mesh turned round: for every point of the photo, the point of the print that lands there */
export function buildLookup({ mesh, width, height }: Pick<Mockup, "mesh" | "width" | "height">): Lookup {
  const out: Lookup = {
    width: LOOKUP_WIDTH,
    height: Math.round((LOOKUP_WIDTH * height) / width),
    data: new Float32Array(0),
  }
  out.data = new Float32Array(out.width * out.height * 2).fill(NOWHERE)

  const corner = (col: number, row: number): Corner => {
    const u = -MARGIN + ((1 + 2 * MARGIN) * col) / COLS
    const v = -MARGIN + ((1 + 2 * MARGIN) * row) / ROWS
    const [x, y] = pointAt(mesh, u, v)
    return { x: (x * LOOKUP_WIDTH) / 1000, y: (y * LOOKUP_WIDTH) / 1000, u, v }
  }
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const [a, b] = [corner(col, row), corner(col + 1, row)]
      const [c, d] = [corner(col, row + 1), corner(col + 1, row + 1)]
      fillTriangle(out, a, b, d)
      fillTriangle(out, a, d, c)
    }
  }
  return out
}
