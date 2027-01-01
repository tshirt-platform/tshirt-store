import { isLowContrast } from "@/lib/print/contrast"
import type { GarmentContext } from "@/lib/print/garment"
import { nounOf } from "@/lib/print/garment-words"
import { t } from "@/lib/texts"
import { colorsMessage, fadesMessage, isTooThin, paleClothMessage } from "./problems"
import type { SideExport } from "./save"

/** Everything about a finished design that would disappoint in print, worst first, in the customer's words */
export function sideProblems(sides: SideExport[], garment: GarmentContext): string[] {
  const { color, shirtType } = garment
  const noun = nounOf(shirtType)
  const found: string[] = []
  if (sides.some((s) => s.outOfBounds > 0)) found.push(t("note.outside.cut"))
  if (color.is_dark && sides.some((s) => s.layout.limits.lightClothOnly)) found.push(paleClothMessage(color, noun))
  if (sides.some((s) => s.textColors.some((fill) => isLowContrast(fill, color.hex)))) found.push(fadesMessage(color, noun))
  if (sides.some((s) => s.lostOnBand)) found.push(t("note.band.some"))
  if (sides.some((s) => s.lowDpiImages > 0)) found.push(t("note.soft.some"))
  if (sides.some((s) => isTooThin(s.thinnestMm, s.layout.limits.minLineMm))) found.push(t("note.thin"))
  for (const { inks, layout } of sides) {
    const most = layout.limits.maxColors
    if (most === null || inks <= most) continue
    found.push(colorsMessage(inks, most))
    break
  }
  return found
}
