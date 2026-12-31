import { PRINT_METHODS, type DesignSide, type PrintArea, type PrintSetup } from "@tshirt-platform/shared"
import type { GarmentArt } from "./garment-art"

/**
 * Scene units across the print area. Fabric works in this space so font sizes,
 * nudge steps and sliders stay human-scale; export multiplies up to the DPI of the print file.
 */
export const EDITOR_PRINT_WIDTH = 800

/** Below this a picture looks soft from arm's length; products can ask for more or less */
export const MIN_PRINT_DPI = 150

/** What the way of printing can do. Only ever a warning: the shop looks at every file */
export interface PrintLimits {
  minImageDpi: number
  /** Null when the product says nothing about it */
  minLineMm: number | null
  maxColors: number | null
  /** The print does not show on dark cloth */
  lightClothOnly: boolean
}

export interface EditorLayout {
  side: DesignSide
  area: PrintArea
  limits: PrintLimits
  /** Print area size in scene units; its top-left corner is the scene origin */
  width: number
  height: number
  /** Scene unit -> pixel of the print file */
  multiplier: number
  /** The garment picture, in scene units */
  art: {
    garment: GarmentArt
    left: number
    top: number
    scale: number
    width: number
    height: number
  }
}

export function limitsOf(print: PrintSetup | undefined): PrintLimits {
  return {
    minImageDpi: print?.min_image_dpi ?? MIN_PRINT_DPI,
    minLineMm: print?.min_line_mm ?? null,
    maxColors: print?.max_colors ?? null,
    lightClothOnly: print ? PRINT_METHODS[print.method].lightClothOnly : false,
  }
}

export function buildEditorLayout(area: PrintArea, garment: GarmentArt, print?: PrintSetup): EditorLayout {
  const unitsPerMm = EDITOR_PRINT_WIDTH / area.widthMm
  const mmPerArtPx = area.flatWidthMm / garment.calibration.bodyWidthPx
  const scale = mmPerArtPx * unitsPerMm

  const printLeftInArt = garment.calibration.centerX + (area.offsetXMm - area.widthMm / 2) / mmPerArtPx
  const printTopInArt = garment.calibration.hpsY + area.topOffsetMm / mmPerArtPx

  return {
    side: area.side,
    area,
    limits: limitsOf(print),
    width: EDITOR_PRINT_WIDTH,
    height: area.heightMm * unitsPerMm,
    multiplier: area.widthPx / EDITOR_PRINT_WIDTH,
    art: {
      garment,
      left: -printLeftInArt * scale,
      top: -printTopInArt * scale,
      scale,
      width: garment.width * scale,
      height: garment.height * scale,
    },
  }
}

/** Effective print resolution of an image drawn at `scaleX` in scene units */
export function effectiveDpi(scaleX: number, layout: EditorLayout): number {
  const pxPerImagePx = scaleX * layout.multiplier
  return pxPerImagePx > 0 ? layout.area.dpi / pxPerImagePx : 0
}

/** Scene rectangle of the whole garment, without the shadow around it */
export function viewBounds(layout: EditorLayout) {
  const { garment, left, top, scale } = layout.art
  return {
    left: left + garment.cloth.left * scale,
    top: top + garment.cloth.top * scale,
    width: garment.cloth.width * scale,
    height: garment.cloth.height * scale,
  }
}

/**
 * Scene rectangle to render for export. Sizes carry a hair of slack because the
 * browser truncates canvas dimensions, and 3118 / 800 * 800 can land on 3117.99.
 */
export function exportRegion(layout: EditorLayout) {
  return {
    left: 0,
    top: 0,
    width: (layout.area.widthPx + 0.01) / layout.multiplier,
    height: (layout.area.heightPx + 0.01) / layout.multiplier,
  }
}
