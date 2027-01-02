import { lazyTexts, t } from "@/lib/texts"

/** A sellable variant reduced to what the editor chooses by */
export interface VariantChoice {
  id: string
  /** Null when the product has no such option */
  color: string | null
  size: string | null
  /** In VND; null when it has none and cannot be sold */
  price: number | null
  /** Made, but none left */
  soldOut?: boolean
}

export interface ProductOptions {
  options?: { id: string; title?: string | null }[] | null
  variants?:
    | {
        id: string
        options?: { option_id?: string | null; value: string }[] | null
        calculated_price?: { calculated_amount?: number | null } | null
        manage_inventory?: boolean | null
        allow_backorder?: boolean | null
        inventory_quantity?: number | null
      }[]
    | null
}

/** What toVariantChoices reads of a variant, as the backend is asked for it */
export const VARIANT_FIELDS =
  "options.id,options.title,variants.id,*variants.options,+variants.calculated_price,variants.manage_inventory,variants.allow_backorder,+variants.inventory_quantity"

export const normalize = (value: string) => value.trim().toLowerCase().normalize("NFC")

/** What shops call these options. The admin reads the same names: `fabric-colors.ts` and `usePrintForm.ts` in tshirt-backend */
const COLOR_OPTION = /^(colou?rs?|màu( sắc| vải| áo)?)$/
const SIZE_OPTION = /^(sizes?|kích (thước|cỡ)|cỡ)$/

export function toVariantChoices(product: ProductOptions): VariantChoice[] {
  const optionId = (name: RegExp) => product.options?.find((o) => name.test(normalize(o.title ?? "")))?.id
  const colorId = optionId(COLOR_OPTION)
  const sizeId = optionId(SIZE_OPTION)
  return (product.variants ?? []).map((variant) => {
    // "" matches nothing: a variant whose value is missing must not pass for any colour or size
    const valueOf = (id: string | undefined) =>
      id ? (variant.options?.find((o) => o.option_id === id)?.value ?? "") : null
    const { inventory_quantity: left } = variant
    // Stock that nobody counts, or that was not asked for, never runs out
    const soldOut = variant.manage_inventory === true && !variant.allow_backorder && typeof left === "number" && left <= 0
    return {
      id: variant.id,
      color: valueOf(colorId),
      size: valueOf(sizeId),
      price: variant.calculated_price?.calculated_amount ?? null,
      ...(soldOut ? { soldOut } : {}),
    }
  })
}

/** The variant sold in this colour and size, or null when the product has none */
export function findVariant(variants: VariantChoice[], color: string, size: string): VariantChoice | null {
  const matches = (value: string | null, wanted: string) => value === null || normalize(value) === normalize(wanted)
  return variants.find((v) => matches(v.color, color) && matches(v.size, size)) ?? null
}

export type Obstacle = "notMade" | "noPrice" | "soldOut"

/** What stands in the way of ordering it; null when nothing does */
export function obstacleTo(variant: VariantChoice | null): Obstacle | null {
  if (!variant) return "notMade"
  if (variant.price === null) return "noPrice"
  return variant.soldOut ? "soldOut" : null
}

const WHY = lazyTexts({ notMade: "unavailable.notMade", noPrice: "unavailable.noPrice", soldOut: "unavailable.soldOut" })

/** The same in the customer's words */
export function whyNot(variant: VariantChoice | null): string | null {
  const obstacle = obstacleTo(variant)
  return obstacle && WHY[obstacle]
}

/**
 * The sizes to choose from, in the order of the size chart. Some of them may not be made in every colour.
 * Without a chart of its own a product has only the sizes of its variants, or a single one that nobody named.
 */
export function offeredSizes(chart: { size: string }[], variants: VariantChoice[], ownChart: boolean): string[] {
  const charted = chart.map((r) => r.size)
  if (variants.length === 0) return charted
  const known = ownChart ? charted : []
  const more = variants.flatMap((v) => (v.size && !charted.some((s) => normalize(s) === normalize(v.size ?? "")) ? [v.size.trim()] : []))
  // The usual sizes come in the usual order, whoever listed them
  const usual = ownChart ? [] : charted.filter((s) => variants.some((v) => v.size !== null && normalize(v.size) === normalize(s)))
  const sizes = [...new Set([...known, ...usual, ...more])]
  return sizes.length > 0 ? sizes : [t("size.one")]
}
