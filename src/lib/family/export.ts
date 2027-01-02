import { toGarmentMeasurements, type GroupSlot } from "@tshirt-platform/shared"
import { KEPT_PROPS } from "@/lib/canvas/scene"
import { exportArtworkPng } from "@/lib/design/export"
import { renderFlatPreview } from "@/lib/design/flat-preview"
import { layoutForGarment, type GarmentContext } from "@/lib/print/garment"
import type { DesignSide } from "@tshirt-platform/shared"
import { cutOf, sceneBox } from "./place"
import type { FamilyPicture } from "./types"

/** Editor units to pixels for the picture in the cart */
const SHOWN_SCALE = 1.5

export interface PieceFiles {
  png: Blob
  json: string
  preview: Blob
}

/** The files of one piece: what is printed, a scene the group can be opened from again, and a picture of the garment */
export async function exportPiece(
  picture: FamilyPicture, garment: GarmentContext, side: DesignSide, slot: GroupSlot, square: boolean
): Promise<PieceFiles> {
  const fabric = await import("fabric")
  const layout = layoutForGarment(garment, side)
  const cut = cutOf(picture, square)
  const box = sceneBox(cut, slot, layout, toGarmentMeasurements(garment.config))
  const canvas = new fabric.StaticCanvas(undefined, { width: layout.width, height: layout.height, enableRetinaScaling: false, renderOnAddRemove: false })
  try {
    const image = await fabric.FabricImage.fromURL(picture.url)
    image.set({
      cropX: cut.left, cropY: cut.top, width: cut.width, height: cut.height,
      originX: "left", originY: "top", left: box.left, top: box.top, scaleX: box.width / cut.width, scaleY: box.height / cut.height,
      label: picture.name, vector: picture.vector,
    })
    canvas.add(image)
    const shown = await exportArtworkPng(canvas, layout, SHOWN_SCALE)
    return {
      png: await exportArtworkPng(canvas, layout),
      json: JSON.stringify(canvas.toObject(KEPT_PROPS)),
      preview: await renderFlatPreview(layout, garment.color, shown),
    }
  } finally {
    void canvas.dispose()
  }
}
