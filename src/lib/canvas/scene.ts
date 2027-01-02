import type { Canvas, StaticCanvas } from "fabric"
import type { GarmentColor } from "@tshirt-platform/shared"
import { until } from "@/lib/abort"
import { tween } from "@/lib/animate"
import { applyPrintClipAll, drawPrintAreaOverlay } from "@/lib/canvas/constraints"
import { mixHex } from "@/lib/mockup/color"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { loadSceneFonts } from "./fonts"
import { STYLE_PROPS } from "./lettering-paint"
import { typedInPanel } from "./objects"
import { SceneBroken } from "./scene-broken"
import { garmentPicture, type GarmentPicture } from "./garment-picture"

/** Properties Fabric leaves out of its JSON unless asked */
export const KEPT_PROPS = ["selectable", "evented", "label", "vector", "drawn", "fills", ...STYLE_PROPS]
const DYE_MS = 260

interface Worn extends GarmentPicture {
  id: string
  hex: string
}
const worn = new WeakMap<Canvas, Worn>()

/** Puts the garment under the design and its folds over it */
async function dressCanvas(canvas: Canvas, layout: EditorLayout, color: GarmentColor, signal?: AbortSignal): Promise<void> {
  const now = worn.get(canvas)
  if (now?.id === layout.art.garment.id && canvas.backgroundImage) {
    if (now.hex !== color.hex) dyeCanvas(canvas, color.hex, false)
    return
  }
  const fabric = await import("fabric")
  const picture = await garmentPicture(layout, color)
  // Nobody waits for this one any more, and the canvas may show another side by now
  signal?.throwIfAborted()
  const place = (el: HTMLCanvasElement) =>
    new fabric.FabricImage(el, {
      left: layout.art.left,
      top: layout.art.top,
      originX: "left",
      originY: "top",
      scaleX: layout.art.width / el.width,
      scaleY: layout.art.height / el.height,
      selectable: false,
      evented: false,
      objectCaching: false,
    })
  canvas.backgroundImage = place(picture.under)
  canvas.overlayImage = place(picture.over)
  canvas.controlsAboveOverlay = true
  worn.set(canvas, { ...picture, id: layout.art.garment.id, hex: color.hex })
}

/** Changes the cloth colour in place */
export function dyeCanvas(canvas: Canvas, hex: string, animate: boolean): void {
  const now = worn.get(canvas)
  if (!now || now.hex === hex) return
  const from = now.hex
  now.hex = hex
  const paint = (t: number) => {
    if (now.hex !== hex) return // a later colour took over
    now.dye(t === 1 ? hex : mixHex(from, hex, t))
    canvas.requestRenderAll()
  }
  if (animate) tween(DYE_MS, paint)
  else paint(1)
}

/** Everything that is not user content: garment, print frame and clipping */
export async function applyScene(canvas: Canvas, layout: EditorLayout, color: GarmentColor, signal?: AbortSignal): Promise<void> {
  await until(dressCanvas(canvas, layout, color, signal), signal)
  await drawPrintAreaOverlay(canvas, layout, color.is_dark)
  await applyPrintClipAll(canvas, layout)
  canvas.requestRenderAll()
}

/** Snapshot of user content only; the garment is rebuilt from the layout */
export function serializeCanvas(canvas: StaticCanvas): string {
  const { backgroundImage, overlayImage } = canvas
  canvas.backgroundImage = canvas.overlayImage = undefined
  try {
    return JSON.stringify(canvas.toObject(KEPT_PROPS))
  } finally {
    Object.assign(canvas, { backgroundImage, overlayImage })
  }
}

/** Fetches what drawing this scene needs. Fails when any of it does not come */
export async function prepareScene(json: string): Promise<void> {
  await Promise.all([loadSceneFonts(json, true), import("./lettering")])
}

export async function restoreCanvas(
  canvas: Canvas,
  json: string,
  layout: EditorLayout,
  color: GarmentColor,
  signal?: AbortSignal
): Promise<void> {
  await until(Promise.all([loadSceneFonts(json), import("./lettering")]), signal)
  const { backgroundImage, overlayImage, renderOnAddRemove } = canvas
  try {
    // It changes the canvas only once every object is ready
    await canvas.loadFromJSON(json, undefined, { signal })
  } catch (cause) {
    canvas.renderOnAddRemove = renderOnAddRemove // Fabric leaves it off
    signal?.throwIfAborted()
    throw new SceneBroken({ cause })
  }
  canvas.getObjects().forEach(typedInPanel) // a saved scene does not say so
  // Loading a scene takes the garment off; the same one goes back on
  Object.assign(canvas, { backgroundImage, overlayImage })
  await applyScene(canvas, layout, color, signal)
}
