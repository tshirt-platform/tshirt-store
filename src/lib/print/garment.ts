import {
  DEFAULT_GARMENT_COLORS,
  DEFAULT_PRINT_CONFIG_META,
  derivePrintArea,
  findGarmentColor,
  parsePrintConfig,
  toGarmentMeasurements,
  type DesignSide,
  type GarmentColor,
  type PrintConfigMeta,
  type ShirtType,
} from "@tshirt-platform/shared"
import { findVariant, type VariantChoice } from "@/lib/product/variants"
import { buildEditorLayout, type EditorLayout } from "./editor-layout"
import { getGarmentArt } from "./garment-art"

export interface GarmentContext {
  productId: string
  productTitle: string | null
  shirtType: ShirtType
  config: PrintConfigMeta
  /** True when the product carries no usable print_config and defaults were used */
  usesDefaultConfig: boolean
  /** Why the product's own config was rejected, if it was present but unusable */
  configError: string | null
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

export interface GarmentInput {
  productId: string
  title?: string | null
  handle?: string | null
  metadata?: Record<string, unknown> | null
  variants?: VariantChoice[]
  search?: {
    color?: string | string[]
    size?: string | string[]
    variantId?: string | string[]
    qty?: string | string[]
    edit?: string | string[]
    lineItemId?: string | string[]
  }
}

function first(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v
  return s ? s : null
}

export function inferShirtType(handle: string | null | undefined): ShirtType {
  const h = (handle ?? "").toLowerCase()
  if (h.includes("hoodie")) return "hoodie"
  if (h.includes("polo")) return "polo"
  return "tshirt"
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
  if (!variant) return `${color.name}: không có size ${size}`
  return variant.price === null ? `${color.name}: chưa có giá` : null
}

export const isColorAvailable = (garment: GarmentContext, color: GarmentColor): boolean =>
  colorProblem(garment, color) === null

export function clampQuantity(n: number): number {
  return Math.min(100, Math.max(1, Math.round(n)))
}

function parseQuantity(raw: string | null): number {
  const n = raw ? parseInt(raw, 10) : NaN
  return Number.isFinite(n) ? clampQuantity(n) : 1
}

export function layoutForGarment(garment: GarmentContext, side: DesignSide): EditorLayout {
  const area = derivePrintArea(toGarmentMeasurements(garment.config), side)
  return buildEditorLayout(area, getGarmentArt(side))
}

function checkPrintFits(config: PrintConfigMeta): string | null {
  try {
    const m = toGarmentMeasurements(config)
    derivePrintArea(m, "front")
    derivePrintArea(m, "back")
    return null
  } catch (e) {
    return e instanceof Error ? e.message : "Invalid print configuration"
  }
}

export function resolveGarment(input: GarmentInput): GarmentContext {
  const raw = input.metadata?.print_config
  const stored = parsePrintConfig(raw)
  const shirtType = stored?.shirt_type ?? inferShirtType(input.handle)
  // The print size goes by the type in the config, so the inferred one has to be in there
  const candidate = stored && { ...stored, shirt_type: shirtType }
  let configError: string | null = null
  if (raw !== undefined && candidate === null) {
    configError = "print_config is malformed"
  } else if (candidate) {
    configError = checkPrintFits(candidate)
  }
  const parsed = configError === null ? candidate : null
  const config = parsed ?? { ...DEFAULT_PRINT_CONFIG_META, shirt_type: shirtType }

  const colorName = first(input.search?.color)
  const color =
    findGarmentColor(colorName, config.colors) ??
    findGarmentColor("Trắng", config.colors) ??
    config.colors[0] ??
    DEFAULT_GARMENT_COLORS[0]

  const garment: GarmentContext = {
    productId: input.productId,
    productTitle: input.title ?? null,
    shirtType,
    config,
    usesDefaultConfig: parsed === null,
    configError,
    color,
    size: first(input.search?.size),
    variantId: first(input.search?.variantId),
    variants: input.variants ?? [],
    quantity: parseQuantity(first(input.search?.qty)),
    editLineItemId: first(input.search?.edit) === "true" ? first(input.search?.lineItemId) : null,
  }
  // The URL's variant may not be the one for the colour on screen, and that colour is what gets printed
  return withColor(garment, color)
}
