export interface EncodedImage {
  blob: Blob
  /** Size of the result relative to the original, 1 when only the quality changed */
  scaleX: number
  scaleY: number
}

/** Quality goes first and pixels last, because pixels are what the print needs */
const STEPS = [
  { quality: 0.92, scale: 1 },
  { quality: 0.85, scale: 1 },
  { quality: 0.85, scale: 0.75 },
  { quality: 0.8, scale: 0.5 },
  { quality: 0.75, scale: 0.35 },
  { quality: 0.7, scale: 0.2 },
]

/** Longest side of a drawing turned into pixels: 13 inches at 300 DPI, within the canvas limit of iOS Safari */
const VECTOR_PIXELS = 4000

/** WebP holds no more per side, and browsers cut off the rest without an error */
const MAX_PIXELS = 16383

/**
 * How far to scale an image before encoding it. A photo has no more detail than its pixels, but
 * the pixel size of an SVG says nothing: browsers give one without a size 150px.
 */
export function rasterScale(type: string, width: number, height: number): number {
  const longest = Math.max(width, height)
  const enlarge = type.startsWith("image/svg") ? Math.max(1, VECTOR_PIXELS / longest) : 1
  return Math.min(enlarge, MAX_PIXELS / longest)
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const chunks: string[] = []
  for (let i = 0; i < bytes.length; i += 0x8000) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)))
  }
  return `data:${blob.type || "application/octet-stream"};base64,${btoa(chunks.join(""))}`
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([^;,]+);base64,(.*)$/.exec(dataUrl)
  if (!match) throw new Error("Not a base64 data URL")
  return new Blob([Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0))], { type: match[1] })
}

function encode(el: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => el.toBlob(resolve, type, quality))
}

/** Re-encodes an image until it fits; null when even the smallest version is too large */
export async function shrinkImage(url: string, type: string, maxBytes: number): Promise<EncodedImage | null> {
  const img = new Image()
  img.src = url
  await img.decode()

  // WebP keeps transparency. A browser that cannot write it falls back to PNG on its own.
  const target = type === "image/jpeg" ? "image/jpeg" : "image/webp"
  const base = rasterScale(type, img.naturalWidth, img.naturalHeight)
  for (const step of STEPS) {
    const scale = base * step.scale
    const el = document.createElement("canvas")
    el.width = Math.max(1, Math.round(img.naturalWidth * scale))
    el.height = Math.max(1, Math.round(img.naturalHeight * scale))
    el.getContext("2d")?.drawImage(img, 0, 0, el.width, el.height)
    const blob = await encode(el, target, step.quality)
    if (blob && blob.size <= maxBytes) {
      return { blob, scaleX: el.width / img.naturalWidth, scaleY: el.height / img.naturalHeight }
    }
  }
  return null
}
