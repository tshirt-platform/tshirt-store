import type { Canvas, FabricObject } from "fabric"
import type { GarmentColor } from "@tshirt-platform/shared"
import { withSvgSize } from "@/lib/design/svg-size"
import { stackWords, TALL, wordsBox } from "@/lib/design/words"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { ShownError } from "@/lib/errors"
import { t } from "@/lib/texts"
import { applyPrintClip } from "./constraints"
import { defaultFont, DESIGN_FONTS, loadDesignFont } from "./fonts"
import { changed, describe, setWidthCm, userObjects } from "./objects"
import { MAX_REDRAWN_PIXELS } from "./printed-dpi"
import { fitLines, inksFor, type DesignTemplate, type TemplateLine } from "./templates"

const MAX_FILE_MB = 10
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/svg+xml"]
const TEXT_SIZE = 100
const NEW_TEXT_WIDTH = 520
const NEW_IMAGE_WIDTH = 560

export interface Easel {
  canvas: Canvas
  layout: EditorLayout
  color: GarmentColor
}

/** Middle of the tallest empty band, so new things do not land on what is already there */
export function freeSpot({ canvas, layout }: Easel): { y: number; height: number } {
  const boxes = userObjects(canvas)
    .filter((o) => o.visible)
    .map((o) => o.getBoundingRect())
    .sort((a, b) => a.top - b.top)
  const tall = layout.height >= TALL * layout.width
  if (boxes.length === 0) return tall ? { y: layout.height * 0.32, height: layout.height * 0.64 } : { y: layout.height / 2, height: layout.height * 0.9 }
  let from = 0
  let best = { top: 0, height: 0 }
  for (const box of [...boxes, { top: layout.height, height: 0 }]) {
    if (box.top - from > best.height) best = { top: from, height: box.top - from }
    from = Math.max(from, box.top + box.height)
  }
  if (best.height < Math.min(150, layout.height * 0.15)) return { y: layout.height * 0.45, height: layout.height * 0.6 }
  return { y: best.top + best.height / 2, height: best.height }
}

export async function place(easel: Easel, obj: FabricObject): Promise<void> {
  await applyPrintClip(obj, easel.layout)
  easel.canvas.add(obj)
  easel.canvas.setActiveObject(obj)
  changed(easel.canvas, obj)
}

export async function makeText(line: TemplateLine, { layout, color }: Easel) {
  const { Lettering } = await import("./lettering")
  const font = DESIGN_FONTS.find((f) => f.label === line.font) ?? defaultFont()
  await loadDesignFont(font.family, font.weight)
  const text = new Lettering(line.text, {
    left: layout.width / 2 + (line.x ?? 0),
    top: line.y,
    originX: "center",
    originY: "center",
    fontFamily: font.family,
    fontWeight: font.weight,
    fontSize: TEXT_SIZE,
    lineHeight: 1.05,
    textAlign: "center",
    charSpacing: line.spacing ?? 0,
    curve: line.curve ?? 0,
    worn: line.worn ?? false,
    ...inksFor(line, color),
    angle: line.angle ?? 0,
  })
  text.scale(Math.min(line.width / text.width, line.maxHeight ? line.maxHeight / text.height : Infinity))
  return text
}

export async function addText(easel: Easel): Promise<void> {
  const spot = freeSpot(easel)
  const line = {
    text: t("start.words"),
    font: defaultFont().label,
    color: "ink",
    width: NEW_TEXT_WIDTH,
    maxHeight: spot.height * 0.8,
    y: spot.y,
  }
  await place(easel, await makeText(line, easel))
}

/** The sentence typed on the home page, where the home page showed it */
export async function addSentence(easel: Easel, sentence: string): Promise<void> {
  const text = stackWords(sentence)
  if (!text) return
  const { width, maxHeight, topFor } = wordsBox(easel.layout)
  const own = await makeText({ text, font: defaultFont().label, color: "ink", width, maxHeight, y: 0 }, easel)
  own.set({ top: topFor(own.getScaledHeight()) + own.getScaledHeight() / 2 })
  await place(easel, own)
}

/** A picture at a size it can be printed at, and small enough for the room there is */
async function addImage(easel: Easel, src: string, { ai, ...about }: { label: string; vector: boolean; ai?: boolean }): Promise<void> {
  const fabric = await import("fabric")
  const img = await fabric.FabricImage.fromURL(src, { crossOrigin: "anonymous" })
  const spot = freeSpot(easel)
  // Marked for the server, which finds it by this in the saved design and makes it sharp
  if (ai && img.width * img.height <= MAX_REDRAWN_PIXELS) img.set({ drawn: true })
  img.set({ ...about, originX: "center", originY: "center", left: easel.layout.width / 2, top: spot.y })
  img.scale(Math.min(NEW_IMAGE_WIDTH / img.width, (spot.height * 0.94) / img.height))
  const { widthCm, sharpCm } = describe(img, easel.layout, easel.color.hex)
  if (sharpCm && widthCm > sharpCm) setWidthCm(img, sharpCm, easel.layout)
  await place(easel, img)
}

/** Puts a customer's file on the shirt. Throws with a message they can act on */
export async function addFile(easel: Easel, file: File): Promise<void> {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new ShownError(t("add.type"))
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new ShownError(t("add.large", { size: MAX_FILE_MB }))
  const url = URL.createObjectURL(await withSvgSize(file))
  try {
    await addImage(easel, url, { label: file.name.replace(/\.[^.]+$/, ""), vector: file.type === "image/svg+xml" })
  } catch {
    URL.revokeObjectURL(url)
    throw new ShownError(t("add.unreadable"))
  }
}

/** A picture made for the customer. The scene holds it like their own file, so it outlives the one on the server */
export async function addDrawnPicture(easel: Easel, picture: Blob, about: string): Promise<void> {
  const url = URL.createObjectURL(picture)
  try {
    await addImage(easel, url, { label: about, vector: false, ai: true })
  } catch {
    URL.revokeObjectURL(url)
    throw new ShownError(t("add.drawn"))
  }
}

/**
 * Like a customer's own file: held as a blob, a saved design carries the picture along and no longer needs the
 * template it came from
 */
async function addPictureTemplate(easel: Easel, { src, name }: { src: string; name: string }): Promise<void> {
  const res = await fetch(src)
  if (res.status === 404) throw new ShownError(t("add.templateGone"))
  let url = ""
  try {
    if (!res.ok) throw new Error(`Answered ${res.status}`)
    // The line can still break off in the middle of the picture
    url = URL.createObjectURL(await res.blob())
    await addImage(easel, url, { label: name, vector: false })
  } catch {
    if (url) URL.revokeObjectURL(url)
    throw new ShownError(t("add.templateFailed"))
  }
}

/** Adds a ready-made design to what is already there: a picture, or lines of text to rewrite */
export async function addTemplate(easel: Easel, template: DesignTemplate): Promise<void> {
  if (template.kind === "picture") return addPictureTemplate(easel, template)
  for (const line of fitLines(template.lines, easel.layout)) {
    const own = await makeText(line, easel)
    await applyPrintClip(own, easel.layout)
    easel.canvas.add(own)
  }
  const last = userObjects(easel.canvas).at(-1)
  if (last) changed(easel.canvas, last)
}
