import type { GroupSlot } from "@tshirt-platform/shared"
import { limitsOf } from "@/lib/print/editor-layout"
import type { GarmentContext } from "@/lib/print/garment"
import { t } from "@/lib/texts"
import { cutOf, dpiOf } from "./place"
import type { Person } from "./types"

/** What keeps this person from being ordered; null when nothing does */
export function missingFor(person: Person, garment: GarmentContext | null): string | null {
  if (!garment) return t("family.missing.product")
  if (!person.picture) return t("family.missing.picture")
  if (!person.size) return t("family.missing.size")
  return garment.variantId ? null : t("family.missing.variant", { color: garment.color.name, size: person.size })
}

const isWhite = (hex: string) => /^#f[a-f0-9]f[a-f0-9]f[a-f0-9]$/i.test(hex)

/** What the customer should know, but may order all the same */
export function warningsFor(person: Person, garment: GarmentContext, slot: GroupSlot, square: boolean): string[] {
  const { picture } = person
  if (!picture) return []
  const coarse = !picture.vector && dpiOf(cutOf(picture, square), slot) < limitsOf(garment.config.print).minImageDpi
  return [
    ...(coarse ? [t("family.warn.coarse")] : []),
    ...(picture.whiteSheet && !isWhite(garment.color.hex) ? [t("family.warn.white")] : []),
  ]
}
