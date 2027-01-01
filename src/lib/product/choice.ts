import { findGarmentColor, type GarmentColor } from "@tshirt-platform/shared"
import { sizesOf, unitPrice, withColor, type GarmentContext } from "@/lib/print/garment"
import { t } from "@/lib/texts"
import { findVariant, normalize, obstacleTo, type Obstacle, type VariantChoice } from "./variants"

type Made = Pick<GarmentContext, "config" | "variants" | "usesDefaultConfig">

/**
 * The colours it is made in, sold out or not. One that no variant has is only a colour the shop knows of, and
 * for a product the shop has described neither way there is none: the usual ten would be our own invention.
 */
export function madeColors({ config, variants, usesDefaultConfig }: Made): GarmentColor[] {
  if (variants.length === 0) return usesDefaultConfig ? [] : config.colors
  return config.colors.filter((c) => variants.some((v) => (v.color === null ? !usesDefaultConfig : normalize(v.color) === normalize(c.name))))
}

/** The colour of this name, if the product is made in it */
export const madeColorNamed = (garment: Made, name: string | null): GarmentColor | null => findGarmentColor(name, madeColors(garment)) ?? null

/** Its variants name colours, but none that can be drawn. Without a colour option there is simply nothing to choose */
export const colorsUnknown = (garment: GarmentContext): boolean =>
  garment.variants.length > 0 && garment.variants.every((v) => v.color !== null) && madeColors(garment).length === 0

/** What the editor lets a design be tried on: the colours it is made in, and the one it is on */
export function designColors(garment: GarmentContext): GarmentColor[] {
  const made = madeColors(garment)
  return made.some((c) => normalize(c.name) === normalize(garment.color.name)) ? made : [...made, garment.color]
}

/** The variants whose prices count: those that can be ordered, or all with a price once nothing can */
export function pricedVariants(variants: VariantChoice[]): VariantChoice[] {
  const open = variants.filter((v) => obstacleTo(v) === null)
  return open.length > 0 ? open : variants.filter((v) => v.price !== null)
}

/** The price of what is chosen. Until there is a size it is the lowest in this colour, and `from` says that others cost more */
export function priceOf(garment: GarmentContext): { amount: number; from: boolean } | null {
  if (garment.variantId && garment.size) {
    const amount = unitPrice(garment)
    return amount === null ? null : { amount, from: false }
  }
  const priced = garment.variants.filter((v) => v.price !== null)
  const inColor = priced.filter((v) => v.color === null || normalize(v.color) === normalize(garment.color.name))
  const available = inColor.filter((v) => obstacleTo(v) === null)
  const prices = [available, inColor, priced].find((list) => list.length > 0)?.flatMap((v) => v.price ?? []) ?? []
  return prices.length > 0 ? { amount: Math.min(...prices), from: Math.max(...prices) > Math.min(...prices) } : null
}

/** Why nothing of this product can be ordered now, in any colour or size; null when something can */
export function closedReason(garment: GarmentContext): string | null {
  if (garment.printBroken) return t("unavailable.print")
  const { variants } = garment
  if (variants.every((v) => v.price === null)) return t("unavailable.all.price")
  if (colorsUnknown(garment)) return t("unavailable.all.colors")
  if (variants.every((v) => obstacleTo(v) !== null)) return t("unavailable.all.soldOut")
  return null
}

function sizeLost(obstacle: Obstacle, color: string, size: string): string {
  if (obstacle === "noPrice") return t("buy.size.changed.noPrice", { color, size })
  return obstacle === "soldOut" ? t("buy.size.changed.soldOut", { color, size }) : t("buy.size.changed.notMade", { color, size })
}

/** Another colour. A size it does not come in is let go, and the customer is told */
export function recolored(garment: GarmentContext, color: GarmentColor): { garment: GarmentContext; note: string | null } {
  const next = withColor(garment, color)
  const { size, variants } = next
  const choosable = size && variants.length > 0 && sizesOf(next).length > 1
  const obstacle = choosable ? obstacleTo(findVariant(variants, next.color.name, size)) : null
  if (!size || !obstacle) return { garment: next, note: null }
  return { garment: { ...next, size: null, variantId: null }, note: sizeLost(obstacle, color.name, size) }
}
