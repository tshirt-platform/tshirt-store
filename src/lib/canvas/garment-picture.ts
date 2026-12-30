import type { GarmentColor } from "@tshirt-platform/shared"
import { luminance, toLinearRgb } from "@/lib/mockup/color"
import { GARMENT_LAYERS } from "@/lib/print/garment-art"
import type { EditorLayout } from "@/lib/print/editor-layout"

type Layers = Record<(typeof GARMENT_LAYERS)[number], HTMLImageElement>

const loaded = new Map<string, Promise<Layers>>()

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

/** The four layers of one side, fetched once */
export function loadGarment(src: string): Promise<Layers> {
  const known = loaded.get(src)
  if (known) return known
  const task = Promise.all(GARMENT_LAYERS.map((layer) => loadImage(`${src}-${layer}.webp`)))
    .then(([shadow, mask, shade, light]) => ({ shadow, mask, shade, light }))
    .catch((e: unknown) => {
      loaded.delete(src)
      throw e
    })
  loaded.set(src, task)
  return task
}

function sheet(layout: EditorLayout) {
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(layout.art.width / layout.art.scale)
  canvas.height = Math.round(layout.art.height / layout.art.scale)
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("2D canvas is not available")
  return { canvas, ctx }
}

export interface GarmentPicture {
  /** Shadow and dyed cloth, below the design */
  under: HTMLCanvasElement
  /** The folds, above the design so the print lies in the cloth */
  over: HTMLCanvasElement
  dye: (hex: string) => void
}

/** A garment that can be dyed again and again without fetching anything */
export async function garmentPicture(layout: EditorLayout, color: GarmentColor): Promise<GarmentPicture> {
  const layers = await loadGarment(layout.art.src)
  const under = sheet(layout)
  const over = sheet(layout)
  const cloth = sheet(layout)
  const { width, height } = under.canvas

  const dye = (hex: string) => {
    const light = luminance(toLinearRgb(hex))
    cloth.ctx.globalCompositeOperation = "copy"
    cloth.ctx.drawImage(layers.mask, 0, 0, width, height)
    cloth.ctx.globalCompositeOperation = "source-in"
    cloth.ctx.fillStyle = hex
    cloth.ctx.fillRect(0, 0, width, height)

    under.ctx.clearRect(0, 0, width, height)
    under.ctx.drawImage(layers.shadow, 0, 0, width, height)
    under.ctx.drawImage(cloth.canvas, 0, 0)

    over.ctx.clearRect(0, 0, width, height)
    // White cloth shows folds softly; on black they are mostly highlights
    over.ctx.globalAlpha = light > 0.7 ? 0.42 : light > 0.3 ? 0.85 : 1
    over.ctx.drawImage(layers.shade, 0, 0, width, height)
    over.ctx.globalAlpha = 0.05 + 0.24 * (1 - Math.min(1, light * 2)) ** 2
    over.ctx.drawImage(layers.light, 0, 0, width, height)
    over.ctx.globalAlpha = 1
  }
  dye(color.hex)
  return { under: under.canvas, over: over.canvas, dye }
}
