import type { GarmentColor } from "@tshirt-platform/shared"
import { sizeProblem, sizesOf, unitPrice, withColor, type GarmentContext } from "@/lib/print/garment"
import { PRINT_BROKEN_MESSAGE } from "@/lib/print/garment-words"
import { normalize, whyNot } from "./variants"

/** The colours it is made in, sold out or not. One that no variant has is only a colour the shop knows of */
export function madeColors({ config, variants }: GarmentContext): GarmentColor[] {
  if (variants.length === 0) return config.colors
  return config.colors.filter((c) => variants.some((v) => v.color === null || normalize(v.color) === normalize(c.name)))
}

/** What the editor lets a design be tried on: the colours it is made in, or all of them while none of those is known */
export function designColors(garment: GarmentContext): GarmentColor[] {
  const made = madeColors(garment)
  return made.length > 0 ? made : garment.config.colors
}

/** The price of what is chosen. Until there is a size it is the lowest in this colour, and `from` says that others cost more */
export function priceOf(garment: GarmentContext): { amount: number; from: boolean } | null {
  if (garment.variantId && garment.size) {
    const amount = unitPrice(garment)
    return amount === null ? null : { amount, from: false }
  }
  const priced = garment.variants.filter((v) => v.price !== null)
  const inColor = priced.filter((v) => v.color === null || normalize(v.color) === normalize(garment.color.name))
  const available = inColor.filter((v) => whyNot(v) === null)
  const prices = [available, inColor, priced].find((list) => list.length > 0)?.flatMap((v) => v.price ?? []) ?? []
  return prices.length > 0 ? { amount: Math.min(...prices), from: Math.max(...prices) > Math.min(...prices) } : null
}

const STILL = "Bạn vẫn thiết kế thử và lưu lại được."

/** Why nothing of this product can be ordered now, in any colour or size; null when something can */
export function closedReason(garment: GarmentContext): string | null {
  if (garment.printBroken) return `${PRINT_BROKEN_MESSAGE}.`
  const { variants } = garment
  if (variants.every((v) => v.price === null)) return `Sản phẩm này chưa có giá nên chưa đặt được. ${STILL}`
  if (madeColors(garment).length === 0) return `Màu của sản phẩm này đang được cập nhật nên chưa đặt được. ${STILL}`
  if (variants.every((v) => whyNot(v) !== null)) return `Sản phẩm này đang hết hàng. ${STILL}`
  return null
}

/** Another colour. A size it does not come in is let go, and the customer is told */
export function recolored(garment: GarmentContext, color: GarmentColor): { garment: GarmentContext; note: string | null } {
  const next = withColor(garment, color)
  const { size } = next
  const problem = size && sizesOf(next).length > 1 ? sizeProblem(next, size) : null
  if (!problem) return { garment: next, note: null }
  return { garment: { ...next, size: null, variantId: null }, note: `Màu ${color.name} ${problem} size ${size}. Bạn chọn size khác nhé.` }
}
