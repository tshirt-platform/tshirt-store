import type { GarmentColor } from "@tshirt-platform/shared"
import { garmentPicture } from "@/lib/canvas/garment-picture"
import { InternalError } from "@/lib/internal-error"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { brandColor } from "@/lib/site/palette"

const OUTPUT_WIDTH = 900
/** The cart shows pictures upright and cuts off what sticks out; a wide bag or a tall hoodie would lose its edges */
const CARD = { width: 900, height: 1125 }

/** Where the print area sits on the garment picture, in that image's own pixels */
export function printRectInArt(layout: EditorLayout) {
  const { art } = layout
  return {
    x: -art.left / art.scale,
    y: -art.top / art.scale,
    width: layout.width / art.scale,
    height: layout.height / art.scale,
  }
}

/** The picture and where the garment goes on it: the photo fills it, a drawing is fitted onto an upright card */
function sheetFor({ width, height, spills }: EditorLayout["art"]["garment"]) {
  if (!spills) return { width: OUTPUT_WIDTH, height: Math.round((height * OUTPUT_WIDTH) / width), k: OUTPUT_WIDTH / width, x: 0, y: 0 }
  const k = Math.min(CARD.width / width, CARD.height / height)
  return { ...CARD, k, x: (CARD.width - width * k) / 2, y: (CARD.height - height * k) / 2 }
}

/** Preview when a product has no photo of a person: the design on the garment lying flat */
export async function renderFlatPreview(
  layout: EditorLayout,
  color: GarmentColor,
  artwork: Blob | null
): Promise<Blob> {
  const [garment, design] = await Promise.all([
    garmentPicture(layout, color),
    artwork ? createImageBitmap(artwork) : null,
  ])
  const { width, height } = layout.art.garment
  const sheet = sheetFor(layout.art.garment)
  const { k, x, y } = sheet
  const out = document.createElement("canvas")
  out.width = sheet.width
  out.height = sheet.height
  const ctx = out.getContext("2d")
  if (!ctx) throw new InternalError("2D canvas is not available")
  ctx.imageSmoothingQuality = "high"

  ctx.fillStyle = brandColor("stage")
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.drawImage(garment.under, x, y, width * k, height * k)
  if (design) {
    const r = printRectInArt(layout)
    ctx.drawImage(design, x + r.x * k, y + r.y * k, r.width * k, r.height * k)
    design.close()
  }
  ctx.drawImage(garment.over, x, y, width * k, height * k)

  return new Promise((resolve, reject) => {
    out.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new InternalError("Preview export failed"))),
      "image/jpeg",
      0.9
    )
  })
}
