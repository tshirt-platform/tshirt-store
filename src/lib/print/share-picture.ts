import { readFile } from "node:fs/promises"
import path from "node:path"
import sharp, { type OverlayOptions } from "sharp"
import { toGarmentMeasurements } from "@tshirt-platform/shared"
import { luminance, toLinearRgb } from "@/lib/mockup/color"
import { foldOpacity } from "./folds"
import { sidesOf, type GarmentContext } from "./garment"
import { garmentArt, type ArtLayer } from "./garment-art"

const SHEET = { width: 1200, height: 630 }
const ROOM = 24

/** Layers are drawings inside a data address, or files of this site */
async function read(src: string): Promise<Buffer> {
  if (src.startsWith("data:")) return Buffer.from(decodeURIComponent(src.slice(src.indexOf(",") + 1)))
  return readFile(path.join(process.cwd(), "public", path.normalize(src)))
}

const faded = (picture: Buffer, opacity: number) =>
  sharp(picture).ensureAlpha().linear([1, 1, 1, opacity], [0, 0, 0, 0]).png().toBuffer()

/** The garment lying flat in the chosen colour on a plain ground, put together from the same layers as in the browser */
export async function sharePicture(garment: GarmentContext, ground: string): Promise<Buffer> {
  const side = sidesOf(garment)[0] ?? "front"
  const art = garmentArt(toGarmentMeasurements(garment.config), side)
  const k = Math.min((SHEET.width - 2 * ROOM) / art.width, (SHEET.height - 2 * ROOM) / art.height)
  const [width, height] = [Math.round(art.width * k), Math.round(art.height * k)]
  const whole = async (src: string) => sharp(await read(src)).resize(width, height, { fit: "fill" }).png().toBuffer()

  const mask = await whole(art.mask)
  const cloth = await sharp({ create: { width, height, channels: 4, background: garment.color.hex } })
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer()

  /** One layer of folds at its place, cut off where the cloth ends */
  const folds = async ({ src, box }: ArtLayer, opacity: number): Promise<OverlayOptions> => {
    if (!box) return { input: await faded(await whole(src), opacity) }
    const [left, top] = [Math.round(box.left * k), Math.round(box.top * k)]
    const [w, h] = [Math.round(box.width * k), Math.round(box.height * k)]
    const large = await sharp(await read(src)).resize(w, h, { fit: "fill" }).png().toBuffer()
    // It reaches past the picture on every side, and sharp wants the part that lies on it
    const [fromX, fromY, toX, toY] = [Math.max(0, left), Math.max(0, top), Math.min(width, left + w), Math.min(height, top + h)]
    const part = await sharp(large).extract({ left: fromX - left, top: fromY - top, width: toX - fromX, height: toY - fromY }).png().toBuffer()
    return { input: await faded(part, opacity), left: fromX, top: fromY }
  }

  const opacity = foldOpacity(luminance(toLinearRgb(garment.color.hex)))
  const over = await Promise.all([...art.shade.map((l) => folds(l, opacity.shade)), ...art.light.map((l) => folds(l, opacity.light))])
  const relief = await sharp({ create: { width, height, channels: 4, background: "#00000000" } }).composite(over).png().toBuffer()
  const cut = art.spills ? await sharp(relief).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer() : relief

  const place = { left: Math.round((SHEET.width - width) / 2), top: Math.round((SHEET.height - height) / 2) }
  const layers = [await whole(art.shadow), cloth, cut, ...(art.details ? [await whole(art.details)] : [])]
  return sharp({ create: { ...SHEET, channels: 4, background: ground } })
    .composite(layers.map((input) => ({ input, ...place })))
    .jpeg({ quality: 86 })
    .toBuffer()
}
