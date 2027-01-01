import type { Canvas, FabricObject } from "fabric"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { brandColor } from "@/lib/site/palette"

/** Canvas cannot read CSS variables */
export const selectColor = () => brandColor("select")

const STROKE = 1.5
const DASH = [7, 6]

type Flagged = FabricObject & {
  _isPrintOverlay?: boolean
  _isCentreLine?: boolean
  excludeFromExport?: boolean
}

export function isPrintOverlay(obj: object): boolean {
  return (obj as Flagged)._isPrintOverlay === true
}

/** User content: everything except the print-area overlay and other export-excluded helpers */
export function isUserObject(obj: object): boolean {
  return !isPrintOverlay(obj) && !(obj as Flagged).excludeFromExport
}

export function isWithinPrintArea(obj: FabricObject, layout: EditorLayout): boolean {
  const b = obj.getBoundingRect()
  return (
    b.left >= 0 &&
    b.top >= 0 &&
    b.left + b.width <= layout.width &&
    b.top + b.height <= layout.height
  )
}

export function validateAllObjects(
  canvas: Canvas,
  layout: EditorLayout
): { valid: boolean; outOfBounds: FabricObject[] } {
  const outOfBounds = canvas
    .getObjects()
    .filter(isUserObject)
    .filter((obj) => !isWithinPrintArea(obj, layout))
  return { valid: outOfBounds.length === 0, outOfBounds }
}

export function removePrintAreaOverlay(canvas: Canvas): void {
  canvas.getObjects().filter(isPrintOverlay).forEach((obj) => canvas.remove(obj))
}

export async function drawPrintAreaOverlay(
  canvas: Canvas,
  layout: EditorLayout,
  onDark: boolean
): Promise<void> {
  const fabric = await import("fabric")
  removePrintAreaOverlay(canvas)
  const stroke = guideColor(onDark)

  // Fabric 7 defaults to a centred origin, so the corner must be explicit
  const frame = new fabric.Rect({
    left: 0,
    top: 0,
    originX: "left",
    originY: "top",
    width: layout.width,
    height: layout.height,
    fill: "transparent",
    stroke,
    strokeWidth: STROKE,
    strokeDashArray: DASH,
    strokeUniform: true,
    opacity: 0.45,
    selectable: false,
    evented: false,
    excludeFromExport: true,
    objectCaching: false,
  })
  ;(frame as Flagged)._isPrintOverlay = true
  canvas.add(frame)
  canvas.sendObjectToBack(frame)

  const centre = new fabric.Line([layout.width / 2, 0, layout.width / 2, layout.height], {
    stroke: selectColor(),
    strokeWidth: STROKE,
    strokeUniform: true,
    selectable: false,
    evented: false,
    excludeFromExport: true,
    objectCaching: false,
    visible: false,
  })
  ;(centre as Flagged)._isPrintOverlay = true
  ;(centre as Flagged)._isCentreLine = true
  canvas.add(centre)
}

/** The frame stays a visible line when the camera is far away, as it is from a small frame on a big garment */
export function scaleGuides(canvas: Canvas): void {
  const grow = Math.max(1, 0.4 / canvas.getZoom())
  for (const obj of canvas.getObjects().filter(isPrintOverlay)) {
    if (obj.strokeWidth === STROKE * grow) continue
    obj.set({ strokeWidth: STROKE * grow, ...(obj.strokeDashArray ? { strokeDashArray: DASH.map((d) => d * grow) } : {}) })
  }
}

/** Against the cloth, which has nothing to do with the colours of the shop */
const guideColor = (onDark: boolean) => (onDark ? "#ffffff" : "#0a2a22")

/** The frame is faint until something is being moved */
export function setGuides(canvas: Canvas, guides: { frame: boolean; centre: boolean; onDark: boolean }): void {
  for (const obj of canvas.getObjects().filter(isPrintOverlay)) {
    if ((obj as Flagged)._isCentreLine) {
      obj.visible = guides.centre
      if (guides.centre) canvas.bringObjectToFront(obj)
    } else obj.set({ opacity: guides.frame ? 1 : 0.45, stroke: guideColor(guides.onDark) })
  }
}

async function printClip(layout: EditorLayout) {
  const fabric = await import("fabric")
  return new fabric.Rect({
    left: 0,
    top: 0,
    width: layout.width,
    height: layout.height,
    originX: "left",
    originY: "top",
    absolutePositioned: true,
  })
}

/** Clip a user object to the print area so nothing outside it is drawn or exported */
export async function applyPrintClip(obj: FabricObject, layout: EditorLayout): Promise<void> {
  obj.clipPath = await printClip(layout)
}

export async function applyPrintClipAll(canvas: Canvas, layout: EditorLayout): Promise<void> {
  for (const obj of canvas.getObjects().filter(isUserObject)) {
    obj.clipPath = await printClip(layout)
  }
  canvas.renderAll()
}
