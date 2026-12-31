import type { Canvas } from "fabric"
import { DESIGN_EXPORT } from "@tshirt-platform/shared"
import { isUserObject } from "@/lib/canvas/constraints"
import { serializeCanvas } from "@/lib/canvas/scene"
import { exportRegion, type EditorLayout } from "@/lib/print/editor-layout"
import { setPngDpi } from "./png-dpi"
import { canEncodeStrips, encodePng } from "./png-encode"
import { withoutCaches } from "./uncached"

function toBlob(el: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    el.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Canvas export failed"))),
      "image/png"
    )
  })
}

const STRIP_HEIGHT = 1024
/** Fabric truncates sizes; a hair more keeps 1023.9999 from losing a row */
const EPSILON = 0.01

/** The print file: exactly the print area in 300 DPI pixels, with the resolution written into it */
function exportPrintFile(canvas: Canvas, layout: EditorLayout): Promise<Blob> {
  const { widthPx, heightPx } = layout.area
  const { multiplier } = layout
  return encodePng({
    width: widthPx,
    height: heightPx,
    dpi: DESIGN_EXPORT.DPI,
    stripHeight: STRIP_HEIGHT,
    readStrip: (top, rows) => {
      const strip = canvas.toCanvasElement(multiplier, {
        left: 0,
        top: top / multiplier,
        width: (widthPx + EPSILON) / multiplier,
        height: (rows + EPSILON) / multiplier,
        filter: isUserObject,
      })
      const ctx = strip.getContext("2d")
      if (!ctx) throw new Error("2D canvas is not available")
      const { data } = ctx.getImageData(0, 0, widthPx, rows)
      strip.width = strip.height = 0 // iOS counts canvases until they are emptied
      return data
    },
  })
}

/**
 * User content only, transparent; the garment drawing and print frame are left out. Without a
 * multiplier this is the 300 DPI print file, with one a smaller picture for the screen.
 */
export async function exportArtworkPng(canvas: Canvas, layout: EditorLayout, multiplier?: number): Promise<Blob> {
  const savedViewport = canvas.viewportTransform
  const { backgroundImage, overlayImage } = canvas

  // toCanvasElement multiplies the live zoom in, so measure from a neutral viewport
  canvas.viewportTransform = [1, 0, 0, 1, 0, 0]
  canvas.backgroundImage = canvas.overlayImage = undefined
  try {
    if (multiplier === undefined && canEncodeStrips()) return await withoutCaches(canvas, () => exportPrintFile(canvas, layout))
    const whole = async () =>
      canvas.toCanvasElement(multiplier ?? layout.multiplier, { ...exportRegion(layout), filter: isUserObject })
    const el = await (multiplier === undefined ? withoutCaches(canvas, whole) : whole())
    const blob = await toBlob(el)
    if (multiplier !== undefined) return blob
    const png = new Uint8Array(await blob.arrayBuffer())
    return new Blob([setPngDpi(png, DESIGN_EXPORT.DPI)], { type: "image/png" })
  } finally {
    Object.assign(canvas, { backgroundImage, overlayImage })
    canvas.viewportTransform = savedViewport
    canvas.requestRenderAll()
  }
}

/** Editable state, so the design can be reopened later */
export function exportDesignJson(canvas: Canvas): Blob {
  return new Blob([serializeCanvas(canvas)], { type: "application/json" })
}

export function hasUserContent(canvas: Canvas): boolean {
  return canvas.getObjects().some(isUserObject)
}
