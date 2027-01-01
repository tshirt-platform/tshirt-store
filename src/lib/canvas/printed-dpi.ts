import type { FabricImage, FabricObject } from "fabric"
import { effectiveDpi, type EditorLayout } from "@/lib/print/editor-layout"

type Custom = FabricObject & { vector?: boolean; drawn?: boolean }

/** A `drawn` picture is drawn again at print size once it is ordered, which makes up for this much enlarging */
const REDRAW_GAIN = 2
/** The largest so many on a side are: MOST in tshirt-backend, src/modules/print-order/drawn-pictures.ts */
const MOST_REDRAWN = 8
/** tshirt-render redraws nothing larger */
export const MAX_REDRAWN_PIXELS = 1_700_000

const isDrawn = (obj: FabricObject): boolean => obj.type === "image" && obj.visible && (obj as Custom).drawn === true
const sizeOf = (obj: FabricObject): number => Math.abs(obj.width * obj.scaleX * obj.height * obj.scaleY)

function isRedrawn(img: FabricImage): boolean {
  if (!(img as Custom).drawn) return false
  const all = img.canvas?.getObjects().filter(isDrawn) ?? []
  return all.length <= MOST_REDRAWN || all.sort((a, b) => sizeOf(b) - sizeOf(a)).indexOf(img) < MOST_REDRAWN
}

/** How fine a picture comes out in print; null for one that is sharp at any size */
export function printedDpi(img: FabricImage, layout: EditorLayout): number | null {
  return (img as Custom).vector ? null : effectiveDpi(img.scaleX, layout) * (isRedrawn(img) ? REDRAW_GAIN : 1)
}
