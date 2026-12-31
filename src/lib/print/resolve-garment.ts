import {
  DEFAULT_GARMENT_COLORS,
  DEFAULT_PRINT_CONFIG_META,
  derivePrintArea,
  findGarmentColor,
  parsePrintConfig,
  printableSides,
  toGarmentMeasurements,
  type PrintConfigMeta,
  type ShirtType,
} from "@tshirt-platform/shared"
import type { VariantChoice } from "@/lib/product/variants"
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

/** A guess from the address, for products whose settings do not say what they are */
export function inferShirtType(handle: string | null | undefined): ShirtType {
  const h = (handle ?? "").toLowerCase()
  if (h.includes("hoodie")) return "hoodie"
  if (h.includes("polo")) return "polo"
  if (/long-?sleeve|dai-tay|tay-dai/.test(h)) return "longsleeve"
  if (/tote|(^|-)tui(-|$)/.test(h)) return "tote"
  return "tshirt"
}

/** Nothing to choose when everything comes in one size */
const onlySize = ({ size_chart }: PrintConfigMeta): string | null => (size_chart.length === 1 ? size_chart[0].size : null)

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
    printBroken: configError !== null && hasFrames(raw),
    color,
    size: first(input.search?.size) ?? onlySize(config),
    variantId: first(input.search?.variantId),
    variants: input.variants ?? [],
    quantity: parseQuantity(first(input.search?.qty)),
    editLineItemId: first(input.search?.edit) === "true" ? first(input.search?.lineItemId) : null,
  }
  // The URL's variant may not be the one for the colour on screen, and that colour is what gets printed
  return withColor(garment, color)
}
