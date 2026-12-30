/** A sellable variant reduced to what the editor chooses by */
export interface VariantChoice {
  id: string
  /** Null when the product has no such option */
  color: string | null
  size: string | null
  /** In VND; null when it has none and cannot be sold */
  price: number | null
}

export interface ProductOptions {
  options?: { id: string; title?: string | null }[] | null
  variants?:
    | {
        id: string
        options?: { option_id?: string | null; value: string }[] | null
        calculated_price?: { calculated_amount?: number | null } | null
      }[]
    | null
}

const normalize = (value: string) => value.trim().toLowerCase()

export function toVariantChoices(product: ProductOptions): VariantChoice[] {
  const optionId = (title: string) => product.options?.find((o) => normalize(o.title ?? "") === title)?.id
  const colorId = optionId("color")
  const sizeId = optionId("size")
  return (product.variants ?? []).map((variant) => {
    // "" matches nothing: a variant whose value is missing must not pass for any colour or size
    const valueOf = (id: string | undefined) =>
      id ? (variant.options?.find((o) => o.option_id === id)?.value ?? "") : null
    return {
      id: variant.id,
      color: valueOf(colorId),
      size: valueOf(sizeId),
      price: variant.calculated_price?.calculated_amount ?? null,
    }
  })
}

/** The variant sold in this colour and size, or null when the product has none */
export function findVariant(variants: VariantChoice[], color: string, size: string): VariantChoice | null {
  const matches = (value: string | null, wanted: string) => value === null || normalize(value) === normalize(wanted)
  return variants.find((v) => matches(v.color, color) && matches(v.size, size)) ?? null
}
