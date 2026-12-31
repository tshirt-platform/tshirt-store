import type { Mesh } from "./mesh"

/**
 * The unevenness of knitted cotton: yarns that run across, thicker spots in them, and loose fibres.
 * Laid over the cloth and the ink alike, or a print looks pasted on. tshirt-render builds the same tile,
 * number for number (app/knit.py, which explains it); a test on each side pins it.
 */
export const KNIT_SIZE = 512
const RANGE = 2.5
const PRINT_WIDTH_MM = 350
const FINEST = 0.45
/** How far each part spreads along and across the yarn, in mm, and how much it counts */
const PARTS = [
  [1.3, 0.3, 0.42],
  [5, 0.55, 0.24],
  [0.3, 0.3, 0.75],
] as const

/** How large a millimetre of the shirt is on the photo, in steps of a quarter pixel */
export function pixelsPerMm(mesh: Mesh, photoWidth: number): number {
  const across = mesh.reduce((sum, row) => sum + row[2][0] - row[0][0], 0) / mesh.length
  return Math.max(0.5, Math.round((((across / 1000) * photoWidth) / PRINT_WIDTH_MM) * 4) / 4)
}

function noise(part: number): Float64Array {
  const out = new Float64Array(KNIT_SIZE * KNIT_SIZE)
  for (let i = 0; i < out.length; i++) {
    let n = i + 1 + part * 1048573
    n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d)
    n = Math.imul(n ^ (n >>> 12), 0x297a2d39)
    out[i] = ((n ^ (n >>> 15)) >>> 0) / 4294967296 - 0.5
  }
  return out
}

/** Blurs along x or y; the tile repeats, so what leaves one side comes in on the other */
function spread(image: Float64Array, sigma: number, along: "x" | "y"): Float64Array {
  const reach = Math.ceil(3 * sigma)
  const last = KNIT_SIZE - 1
  const out = new Float64Array(image.length)
  for (let d = -reach; d <= reach; d++) {
    const weight = Math.exp(-0.5 * (d / sigma) ** 2)
    for (let y = 0; y < KNIT_SIZE; y++) {
      const from = (along === "y" ? (y - d) & last : y) * KNIT_SIZE
      for (let x = 0; x < KNIT_SIZE; x++) out[y * KNIT_SIZE + x] += weight * image[from + (along === "x" ? (x - d) & last : x)]
    }
  }
  return out
}

/** 512 x 512 bytes; 128 is neutral */
export function knitTile(perMm: number): Uint8Array {
  const total = new Float64Array(KNIT_SIZE * KNIT_SIZE)
  PARTS.forEach(([along, across, weight], i) => {
    const wide = spread(noise(i), Math.max(FINEST, along * perMm), "x")
    const part = spread(wide, Math.max(FINEST, across * perMm), "y")
    const mean = part.reduce((a, b) => a + b, 0) / part.length
    const strength = Math.sqrt(part.reduce((a, b) => a + (b - mean) ** 2, 0) / part.length)
    for (let k = 0; k < total.length; k++) total[k] += (weight * (part[k] - mean)) / strength
  })
  return Uint8Array.from(total, (v) => Math.floor(128 + (Math.max(-RANGE, Math.min(RANGE, v)) / RANGE) * 127 + 0.5))
}
