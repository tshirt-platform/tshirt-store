import {
  garmentDrawing,
  type ArtCalibration,
  type DesignSide,
  type GarmentMeasurements,
} from "@tshirt-platform/shared"
import { garmentLayers, type Box } from "./garment-svg"

/** One picture of a layer. Without a box it covers the whole garment picture; with one, that part of it */
export interface ArtLayer {
  src: string
  /** In pixels of the garment picture */
  box?: Box
}

/** A garment lying flat, taken apart so that it can be dyed: shadow, cloth, and the folds over the print */
export interface GarmentArt {
  /** The same for the same picture */
  id: string
  width: number
  height: number
  calibration: ArtCalibration
  /** The cloth itself within the picture; the rest is shadow */
  cloth: Box
  shadow: string
  mask: string
  shade: ArtLayer[]
  light: ArtLayer[]
  /** Parts with a colour of their own: buttons, drawstrings */
  details: string | null
  /** Shade and light run past the edge of the cloth and must be cut off with the mask */
  spills: boolean
}

function photo(side: DesignSide, calibration: ArtCalibration): GarmentArt {
  const src = `/images/garment/${side}`
  return {
    id: src,
    width: 1400,
    height: 1320,
    calibration,
    cloth: { left: 54, top: 56, width: 1292, height: 1212 },
    shadow: `${src}-shadow.webp`,
    mask: `${src}-mask.webp`,
    shade: [{ src: `${src}-shade.webp` }],
    light: [{ src: `${src}-light.webp` }],
    details: null,
    spills: false,
  }
}

// Measured on the photo: the body is 742 px wide, which stands for the width of the smallest size
const T_SHIRT: Record<DesignSide, GarmentArt> = {
  front: photo("front", { bodyWidthPx: 742, centerX: 708, hpsY: 59 }),
  back: photo("back", { bodyWidthPx: 742, centerX: 692, hpsY: 60 }),
}

/** The photographed T-shirt */
export const getGarmentArt = (side: DesignSide): GarmentArt => T_SHIRT[side]

/** Room around the cloth for its shadow, in millimetres */
const MARGIN = 45
/** Longest side of a drawn garment, in pixels: about as sharp as the photo */
const LONGEST = 1400
/** Real folds, photographed on the T-shirt: three widths of a body, so they reach over sleeves too */
const FOLDS = { shade: "/images/garment/folds-shade.webp", light: "/images/garment/folds-light.webp", bodies: 3 }

const drawn = new Map<string, GarmentArt>()
const KEPT = 60

/** Flat width of the smallest size, which print areas are measured against */
const flatWidthMm = ({ sizeChart }: GarmentMeasurements) => Math.min(...sizeChart.map((r) => r.chest)) * 5

function drawArt(garment: GarmentMeasurements, side: DesignSide, id: string): GarmentArt {
  const type = garment.shirtType ?? "tshirt"
  const drawing = garmentDrawing(garment, side)
  const { bounds } = drawing
  const box = { left: bounds.left - MARGIN, top: bounds.top - MARGIN, width: bounds.width + 2 * MARGIN, height: bounds.height + 2 * MARGIN }
  const k = LONGEST / Math.max(box.width, box.height)
  const size = { width: Math.round(box.width * k), height: Math.round(box.height * k) }
  const collar = side === "front" && (type === "polo" || type === "longsleeve")
  const layers = garmentLayers({ type, drawing, behind: collar ? garmentDrawing(garment, "back").cloth[2] : null }, box, size)
  const bodyWidth = flatWidthMm(garment)
  const folds = {
    left: (-(FOLDS.bodies / 2) * bodyWidth - box.left) * k,
    top: MARGIN * k,
    width: FOLDS.bodies * bodyWidth * k,
    height: bounds.height * k,
  }
  return {
    id,
    ...size,
    calibration: { bodyWidthPx: bodyWidth * k, centerX: -box.left * k, hpsY: -box.top * k },
    cloth: { left: MARGIN * k, top: MARGIN * k, width: bounds.width * k, height: bounds.height * k },
    shadow: layers.shadow,
    mask: layers.mask,
    shade: [{ src: FOLDS.shade, box: folds }, { src: layers.shade }],
    light: [{ src: FOLDS.light, box: folds }, { src: layers.light }],
    details: layers.details,
    spills: true,
  }
}

/** The picture of a product: the photo for a T-shirt, a drawing to its own measurements for everything else */
export function garmentArt(garment: GarmentMeasurements, side: DesignSide): GarmentArt {
  if ((garment.shirtType ?? "tshirt") === "tshirt") return T_SHIRT[side]
  const { shirtType, sizeChart, neckDropFrontCm, neckDropBackCm } = garment
  const id = JSON.stringify([shirtType, side, sizeChart.map((r) => [r.shoulder, r.chest, r.length]), neckDropFrontCm, neckDropBackCm])
  const known = drawn.get(id)
  if (known) return known
  const art = drawArt(garment, side, id)
  drawn.set(id, art)
  if (drawn.size > KEPT) drawn.delete(drawn.keys().next().value ?? "")
  return art
}
