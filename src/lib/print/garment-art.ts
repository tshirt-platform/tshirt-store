import type { ArtCalibration, DesignSide } from "@tshirt-platform/shared"

/** A photographed shirt in four layers of the same shape: shadow, mask (the cloth), shade and light */
export interface GarmentArt {
  /** Path of the layers without "-<layer>.webp" */
  src: string
  width: number
  height: number
  calibration: ArtCalibration
}

export const GARMENT_LAYERS = ["shadow", "mask", "shade", "light"] as const

// Measured on the photo: the body is 742 px wide, which stands for the width of the smallest size.
// Polo and hoodie have no photo of their own yet and are drawn on this shirt too.
const SHIRT: Record<DesignSide, GarmentArt> = {
  front: {
    src: "/images/garment/front",
    width: 1400,
    height: 1320,
    calibration: { bodyWidthPx: 742, centerX: 708, hpsY: 59 },
  },
  back: {
    src: "/images/garment/back",
    width: 1400,
    height: 1320,
    calibration: { bodyWidthPx: 742, centerX: 692, hpsY: 60 },
  },
}

/** The cloth itself within the picture; the rest is shadow */
export const CLOTH_BOUNDS = { left: 54, top: 56, width: 1292, height: 1212 }

export const getGarmentArt = (side: DesignSide): GarmentArt => SHIRT[side]
