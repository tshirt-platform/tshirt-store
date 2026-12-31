import { isLowContrast } from "@/lib/print/contrast"
import type { GarmentContext } from "@/lib/print/garment"
import { nounOf } from "@/lib/print/garment-words"
import { colorsMessage, isTooThin, paleClothMessage, thinMessage } from "./problems"
import type { SideExport } from "./save"

/** Everything about a finished design that would disappoint in print, worst first, in the customer's words */
export function sideProblems(sides: SideExport[], garment: GarmentContext): string[] {
  const { color, shirtType } = garment
  const noun = nounOf(shirtType)
  const found: string[] = []
  if (sides.some((s) => s.outOfBounds > 0)) found.push("Có phần nằm ngoài vùng in, sẽ bị cắt")
  if (color.is_dark && sides.some((s) => s.layout.limits.lightClothOnly)) found.push(paleClothMessage(color, noun))
  if (sides.some((s) => s.textColors.some((fill) => isLowContrast(fill, color.hex)))) found.push(`Chữ chìm vào ${noun} ${color.name.toLowerCase()}`)
  if (sides.some((s) => s.lostOnBand)) found.push("Có chữ chìm vào dải nền")
  if (sides.some((s) => s.lowDpiImages > 0)) found.push("Có ảnh in ra sẽ không nét")
  if (sides.some((s) => isTooThin(s.thinnestMm, s.layout.limits.minLineMm))) found.push(thinMessage)
  for (const { inks, layout } of sides) {
    const most = layout.limits.maxColors
    if (most === null || inks <= most) continue
    found.push(colorsMessage(inks, most))
    break
  }
  return found
}
