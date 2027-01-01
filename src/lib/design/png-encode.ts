import { InternalError } from "@/lib/internal-error"
import { buildPhys, crc32 } from "./png-dpi"

const SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const CHANNELS = 4

function chunk(type: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(data.length + 12)
  const view = new DataView(out.buffer)
  view.setUint32(0, data.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(data, 8)
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)))
  return out
}

function header(width: number, height: number): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(13)
  const view = new DataView(data.buffer)
  view.setUint32(0, width)
  view.setUint32(4, height)
  data.set([8, 6, 0, 0, 0], 8) // 8 bits, RGBA, no interlacing
  return chunk("IHDR", data)
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

/**
 * Writes one row as PNG wants it. Rows equal to the one above (empty film, flat colour) become
 * zeros; the rest uses Paeth, which suits photos and flat artwork alike.
 */
export function filterRow(row: Uint8ClampedArray, above: Uint8ClampedArray, out: Uint8Array, at: number): void {
  let same = true
  for (let i = 0; i < row.length && same; i++) same = row[i] === above[i]
  if (same) {
    out[at] = 2 // "Up"; the differences are already zero
    return
  }
  out[at] = 4
  for (let i = 0; i < row.length; i++) {
    const left = i >= CHANNELS ? row[i - CHANNELS] : 0
    const corner = i >= CHANNELS ? above[i - CHANNELS] : 0
    out[at + 1 + i] = row[i] - paeth(left, above[i], corner)
  }
}

export const canEncodeStrips = (): boolean => typeof CompressionStream !== "undefined"

/**
 * A PNG built strip by strip. Phones refuse a canvas the size of a print file (iOS stops at 16.7
 * megapixels, ours has 24), so the picture never exists as one canvas.
 */
export async function encodePng(opts: {
  width: number
  height: number
  dpi: number
  stripHeight: number
  /** RGBA rows from `top`, `rows` of them */
  readStrip: (top: number, rows: number) => Uint8ClampedArray
}): Promise<Blob> {
  const { width, height, dpi, stripHeight, readStrip } = opts
  const stride = width * CHANNELS
  const deflate = new CompressionStream("deflate")
  const compressed = new Response(deflate.readable).arrayBuffer()
  const writer = deflate.writable.getWriter()

  let above: Uint8ClampedArray = new Uint8ClampedArray(stride)
  for (let top = 0; top < height; top += stripHeight) {
    const rows = Math.min(stripHeight, height - top)
    const pixels = readStrip(top, rows)
    if (pixels.length !== rows * stride) throw new InternalError("A strip of the print file has the wrong size")
    const filtered = new Uint8Array(rows * (stride + 1))
    for (let y = 0; y < rows; y++) {
      const row = pixels.subarray(y * stride, (y + 1) * stride)
      filterRow(row, above, filtered, y * (stride + 1))
      above = row
    }
    // Waiting here also lets the page breathe between strips
    await writer.write(filtered)
  }
  await writer.close()

  const data = new Uint8Array(await compressed)
  return new Blob([SIGNATURE, header(width, height), buildPhys(dpi), chunk("IDAT", data), chunk("IEND", new Uint8Array(0))], {
    type: "image/png",
  })
}
