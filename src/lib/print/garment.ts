import {
  derivePrintArea,
  printableSides,
  toGarmentMeasurements,
  type DesignSide,
  type GarmentColor,
  type PrintConfigMeta,
  type ShirtType,
} from "@tshirt-platform/shared"
import { findVariant, offeredSizes, whyNot, type VariantChoice } from "@/lib/product/variants"
import { maxQuantity } from "@/lib/site/selling"
import { t } from "@/lib/texts"
import { buildEditorLayout, type EditorLayout } from "./editor-layout"
import { garmentArt } from "./garment-art"
import { sizeText } from "./garment-words"

export interface GarmentContext {
  productId: string
  productTitle: string | null
  shirtType: ShirtType
  config: PrintConfigMeta
  /** True when the product carries no usable print_config and defaults were used */
  usesDefaultConfig: boolean
  /** Why the product's own config was rejected, if it was present but unusable */
  configError: string | null
  /** Its own frames could not be read. Printed with others it would come out wrong, so it cannot be ordered */
  printBroken: boolean
  color: GarmentColor
  size: string | null
  /** Variant sold in the chosen colour and size; null when there is none */
  variantId: string | null
  /** The product's variants; empty when the product could not be loaded */
  variants: VariantChoice[]
  quantity: number
  /** How many of each size, when several are ordered at once; `size` and `quantity` do not count then */
  counts?: Record<string, number> | null
  /** Cart line whose saved design is being edited, when the editor was opened from the cart */
  editLineItemId: string | null
}

/** The garment in another colour, with the variant that goes with it */
export function withColor(garment: GarmentContext, color: GarmentColor): GarmentContext {
  const { variants, size } = garment
  // Without a size or a variant list there is nothing to match, and the variant given stands
  const variantId = size && variants.length > 0 ? (findVariant(variants, color.name, size)?.id ?? null) : garment.variantId
  return { ...garment, color, variantId }
}

/** The garment in another size, with the variant that goes with it */
export function withSize(garment: GarmentContext, size: string): GarmentContext {
  return withColor({ ...garment, size }, garment.color)
}

/** The sizes a customer picks from */
export const sizesOf = ({ config, variants, usesDefaultConfig }: GarmentContext): string[] =>
  offeredSizes(config.size_chart, variants, !usesDefaultConfig)

/** Why this size cannot be ordered in the colour on screen; null when it can */
export const sizeProblem = ({ variants, color }: GarmentContext, size: string): string | null =>
  variants.length === 0 ? null : whyNot(findVariant(variants, color.name, size))

export const isSizeAvailable = (garment: GarmentContext, size: string): boolean => sizeProblem(garment, size) === null

/** Price of one shirt as chosen; any shirt of the product stands in until a size is picked */
export function unitPrice(garment: GarmentContext): number | null {
  const { variants, variantId } = garment
  if (variantId) return variants.find((v) => v.id === variantId)?.price ?? null
  return variants.find((v) => v.price !== null)?.price ?? null
}

/** Why this colour cannot be ordered in the chosen size, in the customer's words; null when it can */
export function colorProblem(garment: GarmentContext, color: GarmentColor): string | null {
  const { variants, variantId } = garment
  const size = garment.counts ? null : garment.size
  if (!size) {
    // Any size will do. One reason stands for all of them, the most hopeful first
    const made = sizesOf(garment).map((s) => findVariant(variants, color.name, s))
    if (variants.length === 0 || made.some((v) => whyNot(v) === null)) return null
    const nearest = made.find((v) => v && v.price !== null) ?? made.find((v) => v !== null) ?? null
    return t("cloth.why", { color: color.name, reason: whyNot(nearest) ?? "" })
  }
  // The product could not be loaded: only the colour the variant came with is safe to order
  if (variants.length === 0) return !variantId || color.name === garment.color.name ? null : t("cloth.unchecked", { color: color.name })
  const variant = findVariant(variants, color.name, size)
  if (!variant) return t("cloth.noSize", { color: color.name, size: sizeText(size) })
  const reason = whyNot(variant)
  return reason && t("cloth.why", { color: color.name, reason })
}

export const isColorAvailable = (garment: GarmentContext, color: GarmentColor): boolean =>
  colorProblem(garment, color) === null

export function clampQuantity(n: number): number {
  return Math.min(maxQuantity(), Math.max(1, Math.round(n)))
}

/** The sides this product is printed on, front first */
export const sidesOf = (garment: GarmentContext): DesignSide[] => printableSides(garment.config)

/** Throws for a side the product is not printed on */
export function layoutForGarment({ config }: GarmentContext, side: DesignSide): EditorLayout {
  const measurements = toGarmentMeasurements(config)
  return buildEditorLayout(derivePrintArea(measurements, side), garmentArt(measurements, side), config.print)
}
