import {
  DEFAULT_GARMENT_COLORS,
  DEFAULT_PRINT_CONFIG_META,
  derivePrintArea,
  findGarmentColor,
  inferShirtType,
  parsePrintConfig,
  printableSides,
  toGarmentMeasurements,
  type GarmentColor,
  type PrintConfigMeta,
} from "@tshirt-platform/shared"
import { madeColors } from "@/lib/product/choice"
import { findVariant, normalize, offeredSizes, whyNot, type VariantChoice } from "@/lib/product/variants"
import { t } from "@/lib/texts"
import { clampQuantity, withColor, type GarmentContext } from "./garment"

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

/** The size asked for, if there is one like it; when everything comes in one size there is nothing to choose */
function sizeFrom(offered: string[], variants: VariantChoice[], asked: string | null): string | null {
  const listed = asked && offered.find((size) => normalize(size) === normalize(asked))
  // Without the list of variants there is nothing to hold it against
  const found = listed || (variants.length === 0 ? asked : null)
  return found ?? (offered.length === 1 ? offered[0] : null)
}

/** The colour the shop wants seen first, but not when the product is never sold in it */
function defaultColor({ colors }: PrintConfigMeta, variants: VariantChoice[]): GarmentColor {
  const madeOf = (list: VariantChoice[]) => colors.filter((c) => list.some((v) => findVariant([v], c.name, v.size ?? "")))
  const priced = variants.filter((v) => v.price !== null)
  const choice = [madeOf(priced.filter((v) => whyNot(v) === null)), madeOf(priced), colors].find((c) => c.length > 0) ?? colors
  return findGarmentColor(t("start.color"), choice) ?? choice[0] ?? DEFAULT_GARMENT_COLORS[0]
}

function parseQuantity(raw: string | null): number {
  const n = raw ? parseInt(raw, 10) : NaN
  return Number.isFinite(n) ? clampQuantity(n) : 1
}

function checkPrintFits(config: PrintConfigMeta): string | null {
  try {
    const m = toGarmentMeasurements(config)
    for (const side of printableSides(config)) derivePrintArea(m, side)
    return null
  } catch (e) {
    return e instanceof Error ? e.message : "Invalid print configuration"
  }
}

const hasFrames = (raw: unknown): boolean =>
  typeof raw === "object" && raw !== null && "print" in raw && raw.print !== null && raw.print !== undefined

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

  const variants = input.variants ?? []
  const editing = first(input.search?.edit) === "true"
  const usesDefaultConfig = parsed === null
  // A colour it is not made in cannot be ordered. A cart line keeps its own, whatever became of that
  const choice = editing || variants.length === 0 ? config.colors : madeColors({ config, variants, usesDefaultConfig })
  const color = findGarmentColor(first(input.search?.color), choice) ?? defaultColor(config, variants)
  const size = first(input.search?.size)

  const garment: GarmentContext = {
    productId: input.productId,
    productTitle: input.title ?? null,
    shirtType,
    config,
    usesDefaultConfig,
    configError,
    printBroken: configError !== null && hasFrames(raw),
    color,
    // What is in the cart keeps its size, whatever became of it since
    size: editing && size ? size : sizeFrom(offeredSizes(config.size_chart, variants, parsed !== null), variants, size),
    variantId: first(input.search?.variantId),
    variants,
    quantity: parseQuantity(first(input.search?.qty)),
    editLineItemId: editing ? first(input.search?.lineItemId) : null,
  }
  // The URL's variant may not be the one for the colour on screen, and that colour is what gets printed
  return withColor(garment, color)
}
