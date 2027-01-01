import { findGarmentColor, type GarmentColor } from "@tshirt-platform/shared"
import type { ObjectInfo } from "@/lib/canvas/objects"
import { distinctInks } from "@/lib/canvas/ink-shape"
import type { PrintLimits } from "@/lib/print/editor-layout"
import { isColorAvailable, type GarmentContext } from "@/lib/print/garment"
import { nounOf } from "@/lib/print/garment-words"
import { t } from "@/lib/texts"

export interface Problem {
  kind: "outside" | "cloth" | "fades" | "soft" | "thin" | "colors"
  ids: number[]
  message: string
  /** Words on the button that repairs it; null when only the customer can */
  repair: string | null
  /** The cloth colour the repair changes to */
  color?: GarmentColor
  /** How much larger the repair makes it */
  grow?: number
}

/** What a design is printed on: the frame, what the way of printing can do, and what the thing is called */
export interface Surface {
  noun: string
  limits: Pick<PrintLimits, "minLineMm" | "maxColors" | "lightClothOnly">
  widthCm: number
  heightCm: number
  /** A light cloth colour that can be ordered instead; null when there is none */
  lightColor: GarmentColor | null
}

export const PLAIN: Surface = {
  get noun() {
    return nounOf("tshirt")
  },
  limits: { minLineMm: null, maxColors: null, lightClothOnly: false },
  widthCm: Infinity,
  heightCm: Infinity,
  lightColor: null,
}

/** The cloth to offer when a print would not show on this one */
export function lightColorOf(garment: GarmentContext): GarmentColor | null {
  if (garment.editLineItemId) return null
  const light = garment.config.colors.filter((c) => !c.is_dark && isColorAvailable(garment, c))
  return findGarmentColor(t("start.color"), light) ?? light[0] ?? null
}

export const surfaceOf = (garment: GarmentContext, { area, limits }: { area: { widthMm: number; heightMm: number }; limits: PrintLimits }): Surface => ({
  noun: nounOf(garment.shirtType),
  limits,
  widthCm: area.widthMm / 10,
  heightCm: area.heightMm / 10,
  lightColor: lightColorOf(garment),
})

export const formatCm = (v: number): string => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 })

export const isSoft = (o: ObjectInfo) => o.sharpCm !== null && o.widthCm > o.sharpCm * 1.03

/** Lines measured on pixels are only so exact; a hair under the limit is not worth a warning */
export const isTooThin = (mm: number | null, least: number | null): boolean => mm !== null && least !== null && mm < least * 0.9

export const paleClothMessage = (color: GarmentColor, noun: string) => t("note.cloth", { noun, color: color.name.toLowerCase() })
export const fadesMessage = (color: GarmentColor, noun: string) => t("note.fades", { noun, color: color.name.toLowerCase() })
export const colorsMessage = (count: number, most: number) =>
  count > 12 ? t("note.colors.many", { most }) : t("note.colors", { count, most })

/** The most urgent thing that would go wrong in print; one at a time, each with its repair */
export function firstProblem(objects: ObjectInfo[], color: GarmentColor, on: Surface = PLAIN): Problem | null {
  const seen = objects.filter((o) => !o.hidden)
  const { limits, noun } = on
  const outside = seen.filter((o) => o.outside)
  if (outside.length > 0) {
    return { kind: "outside", ids: outside.map((o) => o.id), message: t("note.outside"), repair: t("note.outside.fix") }
  }
  if (limits.lightClothOnly && color.is_dark && seen.length > 0) {
    const light = on.lightColor
    return { kind: "cloth", ids: [], message: paleClothMessage(color, noun), repair: light && t("note.cloth.fix", { noun, color: light.name.toLowerCase() }), ...(light ? { color: light } : {}) }
  }
  const onBand = seen.filter((o) => o.text?.fades && o.text.style?.band)
  if (onBand.length > 0) {
    return { kind: "fades", ids: onBand.map((o) => o.id), message: t("note.band"), repair: t("note.band.fix") }
  }
  const faded = seen.filter((o) => o.text?.fades)
  if (faded.length > 0) {
    return { kind: "fades", ids: faded.map((o) => o.id), message: fadesMessage(color, noun), repair: color.is_dark ? t("note.fades.white") : t("note.fades.black") }
  }
  const soft = seen.find(isSoft)
  if (soft?.sharpCm) {
    const size = formatCm(Math.floor(soft.sharpCm * 10) / 10)
    return { kind: "soft", ids: [soft.id], message: t("note.soft", { size }), repair: t("note.soft.fix", { size }) }
  }
  const thin = seen.find((o) => isTooThin(o.ink?.thinnestMm ?? null, limits.minLineMm))
  if (thin?.ink?.thinnestMm && limits.minLineMm) {
    const grow = (limits.minLineMm / thin.ink.thinnestMm) * 1.02
    const fits = thin.widthCm * grow <= on.widthCm && thin.heightCm * grow <= on.heightCm
    // Larger than the picture has detail for would only trade one fault for another
    const sharp = thin.sharpCm === null || thin.widthCm * grow <= thin.sharpCm
    return { kind: "thin", ids: [thin.id], message: t("note.thin"), repair: fits && sharp ? t("note.thin.fix") : null, grow }
  }
  const inks = distinctInks(seen.flatMap((o) => o.ink?.colors ?? [])).length
  if (limits.maxColors !== null && inks > limits.maxColors) {
    return { kind: "colors", ids: [], message: colorsMessage(inks, limits.maxColors), repair: null }
  }
  return null
}
