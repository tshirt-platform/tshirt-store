import { MOCKUP_AREA, toMockupRect } from "@tshirt-platform/shared"
import { InternalError } from "@/lib/internal-error"
import type { EditorLayout } from "@/lib/print/editor-layout"

const WIDTH = 1050
const HEIGHT = Math.round((WIDTH * MOCKUP_AREA.heightMm) / MOCKUP_AREA.widthMm)

export interface PlacedArtwork {
  /** The design on a sheet the size of the mockup area, where this product prints it */
  canvas: HTMLCanvasElement
  /** Vertical middle of the inked part, 0..1 of the sheet; what a close-up looks at */
  middle: number
}

function inkedMiddle(ctx: CanvasRenderingContext2D): number {
  const step = 10
  const small = document.createElement("canvas")
  small.width = WIDTH / step
  small.height = HEIGHT / step
  const probe = small.getContext("2d", { willReadFrequently: true })
  if (!probe) return 0.4
  probe.drawImage(ctx.canvas, 0, 0, small.width, small.height)
  const { data } = probe.getImageData(0, 0, small.width, small.height)
  let first = -1
  let last = -1
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 8) continue
    const y = Math.floor(i / 4 / small.width)
    if (first < 0) first = y
    last = y
  }
  return first < 0 ? 0.4 : (first + last + 1) / 2 / small.height
}

/** Mockup meshes cover a full T-shirt print; a product with a smaller print fills part of that. No layout: a side left bare */
export async function placeArtwork(artwork: Blob | HTMLCanvasElement | null, layout: EditorLayout | null): Promise<PlacedArtwork> {
  const canvas = document.createElement("canvas")
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new InternalError("2D canvas is not available")
  if (!artwork || !layout) return { canvas, middle: 0.4 }

  const image = await createImageBitmap(artwork)
  const rect = toMockupRect(layout.area)
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(image, rect.x * WIDTH, rect.y * HEIGHT, rect.width * WIDTH, rect.height * HEIGHT)
  image.close()
  return { canvas, middle: inkedMiddle(ctx) }
}
