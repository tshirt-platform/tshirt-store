import { inflateSync } from "node:zlib"
import { describe, expect, it } from "vitest"
import { encodePng } from "../png-encode"

/** A plain PNG reader, enough to prove that what was written can be read back */
async function decode(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const view = new DataView(bytes.buffer)
  const chunks = new Map<string, Uint8Array>()
  for (let at = 8; at < bytes.length; ) {
    const length = view.getUint32(at)
    chunks.set(String.fromCharCode(...bytes.subarray(at + 4, at + 8)), bytes.slice(at + 8, at + 8 + length))
    at += length + 12
  }
  const head = new DataView(chunks.get("IHDR")!.buffer)
  const [width, height] = [head.getUint32(0), head.getUint32(4)]
  const raw = inflateSync(chunks.get("IDAT")!)
  const stride = width * 4
  const out = new Uint8Array(height * stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? out[y * stride + x - 4] : 0
      const b = y > 0 ? out[(y - 1) * stride + x] : 0
      const c = x >= 4 && y > 0 ? out[(y - 1) * stride + x - 4] : 0
      const p = a + b - c
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]
      const guess = filter === 2 ? b : pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      out[y * stride + x] = raw[y * (stride + 1) + 1 + x] + guess
    }
  }
  return { width, height, pixels: out, dpi: Math.round(new DataView(chunks.get("pHYs")!.buffer).getUint32(0) * 0.0254) }
}

function picture(width: number, height: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < data.length; i++) data[i] = i < data.length / 3 ? 0 : (i * 73 + (i >> 5) * 31) % 256
  return data
}

describe("encodePng", () => {
  it.each([1, 7, 64])("gives back every pixel when written in strips of %i rows", async (stripHeight) => {
    const [width, height] = [23, 41]
    const source = picture(width, height)
    const png = await encodePng({
      width,
      height,
      dpi: 300,
      stripHeight,
      readStrip: (top, rows) => source.slice(top * width * 4, (top + rows) * width * 4),
    })
    const read = await decode(png)
    expect([read.width, read.height, read.dpi]).toEqual([width, height, 300])
    expect(Buffer.compare(read.pixels, new Uint8Array(source))).toBe(0)
  })

  it("refuses a strip of the wrong size instead of writing a broken file", async () => {
    const broken = encodePng({ width: 4, height: 4, dpi: 300, stripHeight: 4, readStrip: () => new Uint8ClampedArray(8) })
    await expect(broken).rejects.toMatchObject({ cause: expect.stringContaining("wrong size") })
  })
})
