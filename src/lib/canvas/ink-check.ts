import type { FabricImage, FabricObject, FabricText } from "fabric"
import { normalizeHex } from "@/lib/print/contrast"
import type { Lettering } from "./lettering"
import { OUTLINE } from "./lettering-layout"
import { distinctInks, inksOf, thinnestRun } from "./ink-shape"

/** What a way of printing with few inks or thick lines has to know about an object */
export interface InkInfo {
  colors: string[]
  /** Thinnest line as it will be printed; null when there is none to speak of */
  thinnestMm: number | null
}

const isLettering = (obj: FabricText): obj is Lettering => obj.type === "lettering"

function pen(width: number, height: number): CanvasRenderingContext2D | null {
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  return canvas.getContext("2d", { willReadFrequently: true })
}

const strokes = new Map<string, number | null>()
const LETTER = 160
const THIN_SHARE = { text: 0.04, picture: 0.0025 }

/** Thinnest stroke of these letters, as a share of the font size */
function strokeOf(text: string, family: string, weight: string | number): number | null {
  const letters = [...new Set(text.replace(/\s/g, ""))].slice(0, 24)
  if (letters.length === 0) return null
  const key = `${family}|${weight}|${letters.join("")}`
  const known = strokes.get(key)
  if (known !== undefined) return known
  const font = `${weight} ${LETTER}px "${family}"`
  const ctx = pen(LETTER * 1.6 * letters.length, LETTER * 2)
  if (!ctx) return null
  ctx.font = font
  letters.forEach((letter, i) => ctx.fillText(letter, LETTER * (0.2 + 1.6 * i), LETTER * 1.4))
  const { width, height } = ctx.canvas
  const run = thinnestRun(ctx.getImageData(0, 0, width, height).data, width, height, THIN_SHARE.text)
  const stroke = run === null ? null : run / LETTER
  if (document.fonts.check(font, text)) strokes.set(key, stroke)
  return stroke
}

function textInk(obj: FabricText, mmPerUnit: number): InkInfo {
  const styled = isLettering(obj)
  const used = styled ? [obj.fill, obj.outline, obj.block, obj.band] : [obj.fill]
  const stroke = strokeOf(obj.text, obj.fontFamily, obj.fontWeight)
  const thinnest = stroke === null ? null : styled && obj.outline ? Math.min(stroke, OUTLINE) : stroke
  return {
    colors: distinctInks(used.flatMap((c) => normalizeHex(c) ?? [])),
    thinnestMm: thinnest === null ? null : thinnest * obj.fontSize * obj.scaleX * mmPerUnit,
  }
}

interface PictureInk {
  colors: string[]
  /** Thinnest line as a share of the picture's width */
  thinnest: number | null
}
const pictures = new WeakMap<object, PictureInk>()
const [COLOR_SAMPLE, LINE_SAMPLE] = [140, 1000]

function readPicture(el: CanvasImageSource, width: number, height: number): PictureInk {
  const sample = (most: number, smooth: boolean) => {
    const k = Math.min(1, most / Math.max(width, height))
    const ctx = pen(width * k, height * k)
    if (!ctx) return null
    // Blending neighbours would make up colours that are not in the picture
    ctx.imageSmoothingEnabled = smooth
    ctx.drawImage(el, 0, 0, ctx.canvas.width, ctx.canvas.height)
    return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
  }
  try {
    const colors = sample(COLOR_SAMPLE, false)
    const lines = sample(LINE_SAMPLE, true)
    const run = lines && thinnestRun(lines.data, lines.width, lines.height, THIN_SHARE.picture)
    return { colors: colors ? inksOf(colors.data) : [], thinnest: run && lines ? run / lines.width : null }
  } catch {
    return { colors: [], thinnest: null } // a picture the browser will not let us read is not judged
  }
}

function imageInk(obj: FabricImage, mmPerUnit: number): InkInfo {
  const el = obj.getElement()
  const known = pictures.get(el) ?? readPicture(el, obj.width, obj.height)
  pictures.set(el, known)
  return { colors: known.colors, thinnestMm: known.thinnest === null ? null : known.thinnest * obj.getScaledWidth() * mmPerUnit }
}

/** Null for shapes that are neither words nor a picture */
export function inkInfo(obj: FabricObject, mmPerUnit: number): InkInfo | null {
  if ("text" in obj) return textInk(obj as FabricText, mmPerUnit)
  return obj.type === "image" ? imageInk(obj as FabricImage, mmPerUnit) : null
}
