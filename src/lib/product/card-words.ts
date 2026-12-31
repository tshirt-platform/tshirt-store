import type { DesignSide } from "@tshirt-platform/shared"
import { inOrder } from "./sizes"

/** "S đến XXL", or the one size there is. The sizes come from small to large */
export function sizesText(sizes: string[]): string {
  if (sizes.length < 2) return sizes[0] ?? ""
  if (sizes.length === 2) return `${sizes[0]}, ${sizes[1]}`
  return inOrder(sizes) ? `${sizes[0]} đến ${sizes[sizes.length - 1]}` : `${sizes.length} size`
}

/** Where it can be printed. Nothing for a product whose print area is not known, or being repaired */
export function sidesText(sides: DesignSide[]): string {
  if (sides.length === 0) return ""
  if (sides.length > 1) return "in 2 mặt"
  return sides[0] === "front" ? "in mặt trước" : "in mặt sau"
}
