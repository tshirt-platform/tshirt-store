import type { Canvas, FabricObject } from "fabric"
import type { GarmentColor } from "@tshirt-platform/shared"
import { withSvgSize } from "@/lib/design/svg-size"
import { stackWords, WORDS_BOX } from "@/lib/design/words"
import { inkOn, isLowContrast } from "@/lib/print/contrast"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { applyPrintClip } from "./constraints"
import { DESIGN_FONTS, loadDesignFont } from "./fonts"
import { changed, describe, setWidthCm, userObjects } from "./objects"
import type { DesignTemplate, TemplateLine } from "./templates"

const MAX_FILE_SIZE = 10 * 1024 * 1024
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
function freeSpot({ canvas, layout }: Easel): { y: number; height: number } {
  const boxes = userObjects(canvas)
    .filter((o) => o.visible)
    .map((o) => o.getBoundingRect())
    .sort((a, b) => a.top - b.top)
  if (boxes.length === 0) return { y: layout.height * 0.32, height: layout.height * 0.64 }
  let from = 0
  let best = { top: 0, height: 0 }
  for (const box of [...boxes, { top: layout.height, height: 0 }]) {
    if (box.top - from > best.height) best = { top: from, height: box.top - from }
    from = Math.max(from, box.top + box.height)
  }
  if (best.height < 150) return { y: layout.height * 0.45, height: layout.height * 0.6 }
  return { y: best.top + best.height / 2, height: best.height }
}

async function place(easel: Easel, obj: FabricObject): Promise<void> {
  await applyPrintClip(obj, easel.layout)
  easel.canvas.add(obj)
  easel.canvas.setActiveObject(obj)
  changed(easel.canvas, obj)
}

async function makeText(line: TemplateLine, layout: EditorLayout) {
  const fabric = await import("fabric")
  const font = DESIGN_FONTS.find((f) => f.label === line.font) ?? DESIGN_FONTS[0]
  await loadDesignFont(font.family, font.weight)
  const text = new fabric.IText(line.text, {
    left: layout.width / 2,
    top: line.y,
    originX: "center",
    originY: "center",
    fontFamily: font.family,
    fontWeight: font.weight,
    fontSize: TEXT_SIZE,
    lineHeight: 1.05,
    textAlign: "center",
    fill: line.color,
    angle: line.angle ?? 0,
    editable: false, // words are typed in the panel, which also works with a phone keyboard
  })
  text.scale(Math.min(line.width / text.width, line.maxHeight ? line.maxHeight / text.height : Infinity))
  return text
}

export async function addText(easel: Easel): Promise<void> {
  const spot = freeSpot(easel)
  const line = {
    text: "Chữ của bạn",
    font: "Áp phích",
    color: inkOn(easel.color).hex,
    width: NEW_TEXT_WIDTH,
    maxHeight: spot.height * 0.8,
    y: spot.y,
  }
  await place(easel, await makeText(line, easel.layout))
}

/** The sentence typed on the home page, where the home page showed it */
export async function addSentence(easel: Easel, sentence: string): Promise<void> {
  const text = stackWords(sentence)
  if (!text) return
  const { width, maxHeight, top } = WORDS_BOX
  const own = await makeText({ text, font: "Áp phích", color: inkOn(easel.color).hex, width, maxHeight, y: 0 }, easel.layout)
  own.set({ top: top + own.getScaledHeight() / 2 })
  await place(easel, own)
}

/** A picture at a size it can be printed at, and small enough for the room there is */
async function addImage(easel: Easel, src: string, about: { label: string; vector: boolean }): Promise<void> {
  const fabric = await import("fabric")
  const img = await fabric.FabricImage.fromURL(src, { crossOrigin: "anonymous" })
  const spot = freeSpot(easel)
  img.set({ ...about, originX: "center", originY: "center", left: easel.layout.width / 2, top: spot.y })
  img.scale(Math.min(NEW_IMAGE_WIDTH / img.width, (spot.height * 0.94) / img.height))
  const { widthCm, sharpCm } = describe(img, easel.layout, easel.color.hex)
  if (sharpCm && widthCm > sharpCm) setWidthCm(img, sharpCm, easel.layout)
  await place(easel, img)
}

/** Puts a customer's file on the shirt. Throws with a message they can act on */
export async function addFile(easel: Easel, file: File): Promise<void> {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new Error("Chỉ nhận ảnh JPG, PNG hoặc SVG")
  if (file.size > MAX_FILE_SIZE) throw new Error("Ảnh phải nhỏ hơn 10 MB")
  const url = URL.createObjectURL(await withSvgSize(file))
  try {
    await addImage(easel, url, { label: file.name.replace(/\.[^.]+$/, ""), vector: file.type === "image/svg+xml" })
  } catch {
    URL.revokeObjectURL(url)
    throw new Error("Không đọc được ảnh này. Hãy lưu lại file hoặc dùng ảnh khác.")
  }
}

/** Adds a ready-made design to what is already there: a picture, or lines of text to rewrite */
export async function addTemplate(easel: Easel, template: DesignTemplate): Promise<void> {
  if (template.kind === "picture") return addImage(easel, template.src, { label: template.name, vector: false })
  const ink = inkOn(easel.color).hex
  for (const line of template.lines) {
    const plain = line.color === "ink" || isLowContrast(line.color, easel.color.hex)
    const own = await makeText({ ...line, color: plain ? ink : line.color }, easel.layout)
    await applyPrintClip(own, easel.layout)
    easel.canvas.add(own)
  }
  const last = userObjects(easel.canvas).at(-1)
  if (last) changed(easel.canvas, last)
}
