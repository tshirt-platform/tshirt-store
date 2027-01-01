import { InternalError } from "@/lib/internal-error"

export interface EncodedImage {
  blob: Blob
  /** Size of the result relative to the original, 1 when only the quality changed */
  scaleX: number
  scaleY: number
}

/** Below this a print is no longer worth keeping, and the customer is asked for a smaller file */
const MIN_SCALE = 0.2
const MAX_ATTEMPTS = 10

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
  if (!match) throw new InternalError("Not a base64 data URL")
  return new Blob([Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0))], { type: match[1] })
}

function encode(el: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => el.toBlob(resolve, type, quality))
}

/**
 * The scale for the next attempt, from how far the last one was over. File size follows the
 * number of pixels, so its root gives the side. Pixels are what the print needs: no more go
 * than it takes.
 */
export function nextScale(scale: number, bytes: number, maxBytes: number): number {
  return Math.max(MIN_SCALE, scale * Math.min(0.95, Math.sqrt(maxBytes / bytes) * 0.98))
}

/** Re-encodes an image until it fits; null when even the smallest version is too large */
export async function shrinkImage(url: string, type: string, maxBytes: number): Promise<EncodedImage | null> {
  const img = new Image()
  img.src = url
  await img.decode()

  // WebP keeps transparency. Safari cannot write it and gives a PNG, which has no quality to lower.
  const target = type === "image/jpeg" ? "image/jpeg" : "image/webp"
  const base = rasterScale(type, img.naturalWidth, img.naturalHeight)
  let scale = 1
  let quality = 0.92
  let tooLarge = Infinity
  let best: EncodedImage | null = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const el = document.createElement("canvas")
    el.width = Math.max(1, Math.round(img.naturalWidth * base * scale))
    el.height = Math.max(1, Math.round(img.naturalHeight * base * scale))
    el.getContext("2d")?.drawImage(img, 0, 0, el.width, el.height)
    const blob = await encode(el, target, quality)
    if (blob && blob.size <= maxBytes) {
      best = { blob, scaleX: el.width / img.naturalWidth, scaleY: el.height / img.naturalHeight }
      // The estimate can overshoot, so go back up while there is a worthwhile gap
      if (scale === 1 || scale > tooLarge * 0.92) return best
      scale = (scale + tooLarge) / 2
      continue
    }

    if (blob?.type === target && quality > 0.85) {
      quality = 0.85
      continue
    }
    tooLarge = scale
    if (best) {
      const fits = best.scaleX / base
      if (fits > tooLarge * 0.92) return best
      scale = (fits + tooLarge) / 2
      continue
    }
    if (scale === MIN_SCALE) return null
    // No blob at all means the canvas was larger than this browser allows
    scale = blob ? nextScale(scale, blob.size, maxBytes) : Math.max(MIN_SCALE, scale * 0.75)
  }
  return best
}
