import type { Canvas, FabricImage, FabricObject, IText } from "fabric"
import { DESIGN_EXPORT } from "@tshirt-platform/shared"
import { isLowContrast, normalizeHex } from "@/lib/print/contrast"
import { effectiveDpi, type EditorLayout } from "@/lib/print/editor-layout"
import { isUserObject, isWithinPrintArea, MIN_PRINT_DPI } from "./constraints"

/** What the panels need to know about one object. A plain copy, renewed after every change */
export interface ObjectInfo {
  id: number
  kind: "text" | "image" | "other"
  label: string
  widthCm: number
  heightCm: number
  angle: number
  hidden: boolean
  locked: boolean
  outside: boolean
  /** Widest it can print and stay sharp, in cm; null when any size will do */
  sharpCm: number | null
  src: string | null
  text: { content: string; family: string; color: string | null; align: string; fades: boolean } | null
}

type Custom = FabricObject & { label?: string; vector?: boolean }

const ids = new WeakMap<object, number>()
let lastId = 0
export function idOf(obj: object): number {
  const known = ids.get(obj)
  if (known) return known
  ids.set(obj, ++lastId)
  return lastId
}

export const isText = (obj: FabricObject): obj is IText => "text" in obj
export const isImage = (obj: FabricObject): obj is FabricImage => obj.type === "image"

const cmPerUnit = (layout: EditorLayout) => layout.area.widthMm / layout.width / 10

export function describe(obj: FabricObject, layout: EditorLayout, garmentHex: string): ObjectInfo {
  const cm = cmPerUnit(layout)
  const { label, vector } = obj as Custom
  const base = {
    id: idOf(obj),
    widthCm: obj.getScaledWidth() * cm,
    heightCm: obj.getScaledHeight() * cm,
    angle: Math.round(((obj.angle + 540) % 360) - 180),
    hidden: !obj.visible,
    locked: !obj.selectable,
    outside: !isWithinPrintArea(obj, layout),
    sharpCm: null,
    src: null,
    text: null,
  }
  if (isText(obj)) {
    const content = obj.text
    return {
      ...base,
      kind: "text",
      label: content.replace(/\s+/g, " ").trim() || "Chữ trống",
      text: {
        content,
        family: obj.fontFamily,
        color: normalizeHex(obj.fill),
        align: obj.textAlign,
        fades: isLowContrast(obj.fill, garmentHex),
      },
    }
  }
  if (isImage(obj)) {
    const dpi = effectiveDpi(obj.scaleX, layout, DESIGN_EXPORT.DPI)
    const sharp = vector ? null : (base.widthCm * dpi) / MIN_PRINT_DPI
    return { ...base, kind: "image", label: label || "Ảnh", src: obj.getSrc(), sharpCm: sharp }
  }
  return { ...base, kind: "other", label: label || "Hình" }
}

export const userObjects = (canvas: Canvas): FabricObject[] => canvas.getObjects().filter(isUserObject)

export const findObject = (canvas: Canvas, id: number): FabricObject | undefined =>
  userObjects(canvas).find((o) => idOf(o) === id)

/** Words are typed in the panel, which also works with a phone keyboard. Fabric's own typing would bypass it */
export function typedInPanel(obj: FabricObject): void {
  if (isText(obj)) obj.editable = false
}

/** Sizes an object without undoing a stretch it was saved with */
export const setScale = (obj: FabricObject, scaleX: number) =>
  obj.set({ scaleX, scaleY: (scaleX * obj.scaleY) / obj.scaleX })

/** Tells listeners (history, panels) that an object was changed from code */
export function changed(canvas: Canvas, target: FabricObject, done = true): void {
  target.setCoords()
  canvas.requestRenderAll()
  if (done) canvas.fire("object:modified", { target })
  else canvas.fire("object:scaling", { target } as never)
}

/** Runs a change that keeps the object's middle where it is */
function aroundCentre(obj: FabricObject, change: () => void): void {
  const centre = obj.getCenterPoint()
  change()
  obj.setPositionByOrigin(centre, "center", "center")
}

export function setWidthCm(obj: FabricObject, widthCm: number, layout: EditorLayout): void {
  aroundCentre(obj, () => setScale(obj, widthCm / cmPerUnit(layout) / obj.width))
}

export const setAngle = (obj: FabricObject, angle: number) =>
  aroundCentre(obj, () => obj.set({ angle: Math.abs(angle) < 3 ? 0 : angle }))

export const setTextProps = (obj: IText, props: Partial<Pick<IText, "text" | "fill" | "textAlign">>) =>
  aroundCentre(obj, () => {
    obj.set(props)
    obj.initDimensions()
  })

/** Another font at the same printed width, so the design keeps its proportions */
export function setFont(obj: IText, family: string, weight: number): void {
  aroundCentre(obj, () => {
    const width = obj.getScaledWidth()
    obj.set({ fontFamily: family, fontWeight: weight, fontStyle: "normal" })
    obj.initDimensions()
    setScale(obj, width / obj.width)
  })
}

/** Moves an object into the print area, smaller first if it cannot fit */
export function bringInside(obj: FabricObject, layout: EditorLayout): void {
  const box = obj.getBoundingRect()
  const fit = Math.min(1, layout.width / box.width, layout.height / box.height)
  if (fit < 1) aroundCentre(obj, () => setScale(obj, obj.scaleX * fit * 0.98))
  const { left, top, width, height } = obj.getBoundingRect()
  obj.set({
    left: obj.left + Math.max(0, -left) - Math.max(0, left + width - layout.width),
    top: obj.top + Math.max(0, -top) - Math.max(0, top + height - layout.height),
  })
}

/** One step up or down among the customer's own objects; the frame is not one of them */
export function shiftObject(canvas: Canvas, obj: FabricObject, step: 1 | -1): boolean {
  const own = userObjects(canvas)
  const other = own[own.indexOf(obj) + step]
  if (!other) return false
  return canvas.moveObjectTo(obj, canvas.getObjects().indexOf(other))
}
