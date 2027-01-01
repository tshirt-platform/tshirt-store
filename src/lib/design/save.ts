import type { Canvas, FabricImage } from "fabric"
import {
  toGarmentMeasurements,
  toGarmentSnapshot,
  toPlacement,
  type CartLineItemMetadata,
  type DesignAsset,
  type DesignSide,
} from "@tshirt-platform/shared"
import { validateAllObjects, isUserObject } from "@/lib/canvas/constraints"
import { bareInk, describe, isText, lostOnBand, userObjects } from "@/lib/canvas/objects"
import { distinctInks } from "@/lib/canvas/ink-shape"
import { printedDpi } from "@/lib/canvas/printed-dpi"
import { restoreCanvas } from "@/lib/canvas/scene"
import { InternalError } from "@/lib/internal-error"
import type { EditorLayout } from "@/lib/print/editor-layout"
import type { GarmentContext } from "@/lib/print/garment"
import { layoutForGarment, sidesOf } from "@/lib/print/garment"
import { exportArtworkPng } from "./export"

export interface SideExport {
  side: DesignSide
  layout: EditorLayout
  json: string
  png: Blob
  /** Objects that stick out of the print area and will be cut off */
  outOfBounds: number
  /** Raster images that will print too coarse */
  lowDpiImages: number
  /** Size of the inked part on the shirt, in centimetres */
  printedCm: { width: number; height: number }
  /** Colours of the text on this side, to warn when it would vanish on the fabric */
  textColors: string[]
  /** How many inks it takes, and the thinnest line; for products with limits on them */
  inks: number
  thinnestMm: number | null
  /** Some words cannot be told from the band behind them */
  lostOnBand: boolean
}

function printedCm(canvas: Canvas, layout: EditorLayout): SideExport["printedCm"] {
  const boxes = canvas.getObjects().filter(isUserObject).filter((o) => o.visible).map((o) => o.getBoundingRect())
  if (boxes.length === 0) return { width: 0, height: 0 }
  const hold = (v: number, max: number) => Math.min(max, Math.max(0, v))
  const span = (from: number[], to: number[], max: number) => hold(Math.max(...to), max) - hold(Math.min(...from), max)
  const cmPerUnit = layout.area.widthMm / layout.width / 10
  return {
    width: span(boxes.map((b) => b.left), boxes.map((b) => b.left + b.width), layout.width) * cmPerUnit,
    height: span(boxes.map((b) => b.top), boxes.map((b) => b.top + b.height), layout.height) * cmPerUnit,
  }
}

const textColors = (canvas: Canvas): string[] =>
  canvas
    .getObjects()
    .filter(isUserObject)
    .flatMap((o) => (isText(o) && o.visible ? [bareInk(o)] : []))
    .filter((c) => c !== null)

function inkNeeds(canvas: Canvas, layout: EditorLayout, hex: string): Pick<SideExport, "inks" | "thinnestMm"> {
  const inks = userObjects(canvas).filter((o) => o.visible).flatMap((o) => describe(o, layout, hex).ink ?? [])
  const lines = inks.flatMap((i) => i.thinnestMm ?? [])
  return { inks: distinctInks(inks.flatMap((i) => i.colors)).length, thinnestMm: lines.length > 0 ? Math.min(...lines) : null }
}

function countLowDpiImages(canvas: Canvas, layout: EditorLayout): number {
  return canvas
    .getObjects()
    .filter(isUserObject)
    .filter((o): o is FabricImage => o.type === "image")
    .filter((img) => img.visible && (printedDpi(img, layout) ?? Infinity) < layout.limits.minImageDpi).length
}

/** True when a serialized canvas holds at least one object that will print */
export function sideHasContent(json: string | null): boolean {
  if (!json) return false
  try {
    const parsed = JSON.parse(json) as { objects?: { visible?: boolean }[] }
    return Array.isArray(parsed.objects) && parsed.objects.some((o) => o.visible !== false)
  } catch {
    return false
  }
}

/**
 * Exports every side that has content. Only one side lives on the canvas at a time,
 * so each stored side is loaded, exported, and the canvas is put back afterwards.
 */
export async function exportSides(
  canvas: Canvas,
  garment: GarmentContext,
  stored: Record<DesignSide, string | null>,
  current: { side: DesignSide; json: string },
  multiplier?: number
): Promise<SideExport[]> {
  const results: SideExport[] = []
  const currentLayout = layoutForGarment(garment, current.side)

  try {
    for (const side of sidesOf(garment)) {
      const json = side === current.side ? current.json : stored[side]
      if (!json || !sideHasContent(json)) continue

      const layout = layoutForGarment(garment, side)
      await restoreCanvas(canvas, json, layout, garment.color)
      results.push({
        side,
        layout,
        json,
        png: await exportArtworkPng(canvas, layout, multiplier),
        outOfBounds: validateAllObjects(canvas, layout).outOfBounds.length,
        lowDpiImages: countLowDpiImages(canvas, layout),
        printedCm: printedCm(canvas, layout),
        textColors: textColors(canvas),
        ...inkNeeds(canvas, layout, garment.color.hex),
        lostOnBand: canvas.getObjects().some((o) => isUserObject(o) && o.visible && isText(o) && lostOnBand(o)),
      })
    }
  } finally {
    await restoreCanvas(canvas, current.json, currentLayout, garment.color)
  }
  return results
}

export interface UploadedSide {
  side: DesignSide
  pngUrl: string
  jsonUrl: string
  previewUrl: string
}

export function buildCartMetadata(
  garment: GarmentContext,
  uploaded: UploadedSide[]
): CartLineItemMetadata {
  if (uploaded.length === 0) throw new InternalError("A design needs at least one printed side")
  if (!garment.size) throw new InternalError("A size is required")

  const designs: DesignAsset[] = uploaded.map((u) => ({
    side: u.side,
    png_url: u.pngUrl,
    json_url: u.jsonUrl,
    preview_url: u.previewUrl,
    placement: toPlacement(layoutForGarment(garment, u.side).area, toGarmentMeasurements(garment.config)),
  }))

  return {
    designs,
    garment: toGarmentSnapshot(garment.size, garment.color),
    design_png_url: designs[0].png_url,
    design_json_url: designs[0].json_url,
    design_side: designs[0].side,
  }
}
