/** Pure measuring on pixels: how thin the ink gets, and how many inks a picture needs */

const INKED = 128

/**
 * The thinnest line in a picture, in pixels: for every inked pixel the shorter of the stretches of ink
 * through it, across and down. `share` is how much of the ink has to be that thin before it counts, so
 * that the tip of a corner is no line. Null when there is no ink, or nothing but ink.
 */
export function thinnestRun(data: Uint8ClampedArray, width: number, height: number, share: number): number | null {
  const across = new Uint16Array(width * height)
  const counts = new Uint32Array(Math.max(width, height) + 1)
  let inked = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; ) {
      let end = x
      while (end < width && data[(y * width + end) * 4 + 3] >= INKED) end++
      across.fill(end - x, y * width + x, y * width + end)
      inked += end - x
      x = end + 1
    }
  }
  if (inked === 0 || inked === width * height) return null
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; ) {
      let end = y
      while (end < height && across[end * width + x] > 0) end++
      for (let i = y; i < end; i++) counts[Math.min(end - y, across[i * width + x])]++
      y = end + 1
    }
  }
  let seen = 0
  for (let run = 1; run < counts.length; run++) {
    seen += counts[run]
    if (seen >= inked * share) return run
  }
  return null
}

type Rgb = [number, number, number]
/** Colours nearer to each other than this are printed with the same ink */
const SAME_INK = 60
/** Edges are blended; a mixture this rare is no ink of its own */
const LEAST_SHARE = 0.015

const distance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const toHex = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`
const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb

/** The inks a picture is made of, most used first */
export function inksOf(data: Uint8ClampedArray): string[] {
  const bins = new Map<number, { n: number; sum: Rgb }>()
  let inked = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < INKED) continue
    inked++
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4)
    const bin = bins.get(key) ?? { n: 0, sum: [0, 0, 0] }
    bin.n++
    for (let c = 0; c < 3; c++) bin.sum[c] += data[i + c]
    bins.set(key, bin)
  }
  const inks: Rgb[] = []
  for (const { n, sum } of [...bins.values()].sort((a, b) => b.n - a.n)) {
    if (n < inked * LEAST_SHARE) break
    const color = sum.map((v) => v / n) as Rgb
    if (inks.every((ink) => distance(ink, color) > SAME_INK)) inks.push(color)
  }
  return inks.map(toHex)
}

/** One entry for colours that look the same */
export function distinctInks(hexes: string[]): string[] {
  const kept: string[] = []
  for (const hex of hexes) if (kept.every((k) => distance(toRgb(k), toRgb(hex)) > SAME_INK / 2)) kept.push(hex)
  return kept
}
