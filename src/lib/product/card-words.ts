import type { DesignSide } from "@tshirt-platform/shared"
import { t } from "@/lib/texts"
import { inOrder } from "./sizes"

/** "S đến XXL", or the one size there is. The sizes come from small to large */
export function sizesText(sizes: string[]): string {
  if (sizes.length < 2) return sizes[0] ?? ""
  if (sizes.length === 2) return `${sizes[0]}, ${sizes[1]}`
  return inOrder(sizes) ? t("card.sizes.range", { first: sizes[0], last: sizes[sizes.length - 1] }) : t("card.sizes.count", { count: sizes.length })
}

/** Where it can be printed. Nothing for a product whose print area is not known, or being repaired */
export function sidesText(sides: DesignSide[]): string {
  if (sides.length === 0) return ""
  if (sides.length > 1) return t("card.sides.both")
  return sides[0] === "front" ? t("card.sides.front") : t("card.sides.back")
}
