import {
  derivePrintArea,
  printableSides,
  toGarmentMeasurements,
  type DesignSide,
  type GarmentColor,
  type PrintConfigMeta,
  type ShirtType,
} from "@tshirt-platform/shared"
import { findVariant, type VariantChoice } from "@/lib/product/variants"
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

export const isSizeAvailable = (garment: GarmentContext, size: string): boolean =>
  garment.variants.length === 0 || (findVariant(garment.variants, garment.color.name, size)?.price ?? null) !== null

/** Price of one shirt as chosen; any shirt of the product stands in until a size is picked */
export function unitPrice(garment: GarmentContext): number | null {
  const { variants, variantId } = garment
  if (variantId) return variants.find((v) => v.id === variantId)?.price ?? null
  return variants.find((v) => v.price !== null)?.price ?? null
}

/** Why this colour cannot be ordered in the chosen size, in the customer's words; null when it can */
export function colorProblem(garment: GarmentContext, color: GarmentColor): string | null {
  const { variants, size, variantId } = garment
  if (!size) return null
  // The product could not be loaded: only the colour the variant came with is safe to order
  if (variants.length === 0) return !variantId || color.name === garment.color.name ? null : `${color.name}: chưa kiểm tra được`
  const variant = findVariant(variants, color.name, size)
  if (!variant) return `${color.name}: không có ${sizeText(size)}`
  return variant.price === null ? `${color.name}: chưa có giá` : null
}

export const isColorAvailable = (garment: GarmentContext, color: GarmentColor): boolean =>
  colorProblem(garment, color) === null

export function clampQuantity(n: number): number {
  return Math.min(100, Math.max(1, Math.round(n)))
}

/** The sides this product is printed on, front first */
export const sidesOf = (garment: GarmentContext): DesignSide[] => printableSides(garment.config)

/** Throws for a side the product is not printed on */
export function layoutForGarment({ config }: GarmentContext, side: DesignSide): EditorLayout {
  const measurements = toGarmentMeasurements(config)
  return buildEditorLayout(derivePrintArea(measurements, side), garmentArt(measurements, side), config.print)
}
