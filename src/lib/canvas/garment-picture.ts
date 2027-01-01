import type { GarmentColor } from "@tshirt-platform/shared"
import { within } from "@/lib/abort"
import { ShownError } from "@/lib/errors"
import { InternalError } from "@/lib/internal-error"
import { luminance, toLinearRgb } from "@/lib/mockup/color"
import type { ArtLayer, GarmentArt } from "@/lib/print/garment-art"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { foldOpacity } from "@/lib/print/folds"
import { t } from "@/lib/texts"

interface Layers {
  shadow: CanvasImageSource
  mask: CanvasImageSource
  shade: CanvasImageSource
  light: CanvasImageSource
  details: CanvasImageSource | null
}

const loaded = new Map<string, Promise<Layers>>()
/** Garments kept ready: both sides of the one being worked on. Drawn ones hold a lot of pixels */
const KEPT = 2
const SMALL_SCREEN = 900
const PATIENCE_MS = 15_000

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = src
  await within(img.decode(), PATIENCE_MS, new ShownError(t("add.garment")))
  return img
}

function sheet(width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new InternalError("2D canvas is not available")
  return { canvas, ctx }
}

/** Drawings stay sharp at any size, so where there is memory they get more pixels than the photo has */
const sizeFactor = (art: GarmentArt): number => (art.spills && window.innerWidth >= SMALL_SCREEN ? 1.45 : 1)

/** Several layers as one picture, cut off where the cloth ends */
async function cut(layers: ArtLayer[], mask: CanvasImageSource, art: GarmentArt, k: number): Promise<HTMLCanvasElement> {
  const images = await Promise.all(layers.map((l) => loadImage(l.src)))
  const { canvas, ctx } = sheet(art.width * k, art.height * k)
  ctx.imageSmoothingQuality = "high"
  layers.forEach(({ box = { left: 0, top: 0, width: art.width, height: art.height } }, i) => {
    ctx.drawImage(images[i], box.left * k, box.top * k, box.width * k, box.height * k)
  })
  ctx.globalCompositeOperation = "destination-in"
  ctx.drawImage(mask, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** A drawing as pixels: used as it is, the browser would run all its filters again for every use */
function pixels(image: HTMLImageElement, art: GarmentArt, k: number): HTMLCanvasElement {
  const { canvas, ctx } = sheet(art.width * k, art.height * k)
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

async function load(art: GarmentArt): Promise<Layers> {
  const [shadow, mask, details] = await Promise.all([
    loadImage(art.shadow),
    loadImage(art.mask),
    art.details ? loadImage(art.details) : null,
  ])
  if (!art.spills) {
    const [shade, light] = await Promise.all([art.shade, art.light].map((layers) => loadImage(layers[0].src)))
    return { shadow, mask, shade, light, details }
  }
  const k = sizeFactor(art)
  const cloth = pixels(mask, art, k)
  const [shade, light] = await Promise.all([art.shade, art.light].map((layers) => cut(layers, cloth, art, k)))
  // A shadow has nothing sharp in it, so half the pixels will do
  return { shadow: pixels(shadow, art, 0.5), mask: cloth, shade, light, details: details && pixels(details, art, k) }
}

/** The layers of one side, fetched once */
export function loadGarment(art: GarmentArt): Promise<Layers> {
  const known = loaded.get(art.id)
  if (known) return known
  const task: Promise<Layers> = load(art).catch((e: unknown) => {
    // Kept, the failure would answer every later try as well
    if (loaded.get(art.id) === task) loaded.delete(art.id)
    throw e
  })
  loaded.set(art.id, task)
  if (loaded.size > KEPT) loaded.delete(loaded.keys().next().value ?? "")
  return task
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
  const art = layout.art.garment
  const layers = await loadGarment(art)
  const k = sizeFactor(art)
  const [under, over, cloth] = [0, 1, 2].map(() => sheet(art.width * k, art.height * k))
  const { width, height } = under.canvas

  const dye = (hex: string) => {
    const opacity = foldOpacity(luminance(toLinearRgb(hex)))
    cloth.ctx.globalCompositeOperation = "copy"
    cloth.ctx.drawImage(layers.mask, 0, 0, width, height)
    cloth.ctx.globalCompositeOperation = "source-in"
    cloth.ctx.fillStyle = hex
    cloth.ctx.fillRect(0, 0, width, height)

    under.ctx.clearRect(0, 0, width, height)
    under.ctx.drawImage(layers.shadow, 0, 0, width, height)
    under.ctx.drawImage(cloth.canvas, 0, 0)

    over.ctx.clearRect(0, 0, width, height)
    over.ctx.globalAlpha = opacity.shade
    over.ctx.drawImage(layers.shade, 0, 0, width, height)
    over.ctx.globalAlpha = opacity.light
    over.ctx.drawImage(layers.light, 0, 0, width, height)
    over.ctx.globalAlpha = 1
    if (layers.details) over.ctx.drawImage(layers.details, 0, 0, width, height)
  }
  dye(color.hex)
  return { under: under.canvas, over: over.canvas, dye }
}
