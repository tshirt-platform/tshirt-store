import {
  alignSlots, fitInSlot, groupSlot, scaleSlot, toGarmentMeasurements,
  type DesignSide, type GarmentMeasurements, type GroupSlot,
} from "@tshirt-platform/shared"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { withColor, withSize, type GarmentContext } from "@/lib/print/garment"
import { isShirt } from "@/lib/print/garment-words"
import { closedReason, madeColorNamed } from "@/lib/product/choice"
import type { Box, Family, FamilyPicture, Person } from "./types"

export const MIN_SCALE = 0.5

const collarMm = (m: GarmentMeasurements, side: DesignSide): number => (side === "front" ? m.neckDropFrontCm : m.neckDropBackCm) * 10

/** Where pictures go on a product by itself; null where a group cannot be printed */
export const slotOf = ({ config }: GarmentContext, side: DesignSide): GroupSlot | null =>
  groupSlot(toGarmentMeasurements(config), side, config.group_slots)

/** The sides a group wearing this can be printed on */
export const groupSides = (garment: GarmentContext): DesignSide[] => (["front", "back"] as const).filter((side) => slotOf(garment, side) !== null)

/** A shirt, and one the shop has said where to print: a bag has no collar to measure from */
export const canJoin = (garment: GarmentContext): boolean =>
  isShirt(garment.shirtType) && !garment.printBroken && !garment.usesDefaultConfig && closedReason(garment) === null && groupSides(garment).length > 0

/** The garment one person gets */
export function garmentFor(person: Person, garments: GarmentContext[]): GarmentContext | null {
  const product = garments.find((g) => g.productId === person.productId)
  if (!product) return null
  const colored = withColor({ ...product, size: null, variantId: null, quantity: 1 }, madeColorNamed(product, person.color) ?? product.color)
  return person.size ? withSize(colored, person.size) : colored
}

/** The slot of every product in the group, by its id. Null when two of them have no place in common */
export function slotsFor(family: Pick<Family, "side" | "scale" | "people">, garments: GarmentContext[]): Map<string, GroupSlot> | null {
  const ids = [...new Set(family.people.map((p) => p.productId))]
  const own = ids.map((id) => {
    const garment = garments.find((g) => g.productId === id)
    return garment ? slotOf(garment, family.side) : null
  })
  const known = own.filter((s) => s !== null)
  const aligned = known.length === ids.length ? alignSlots(known) : null
  return aligned && new Map(ids.map((id, i) => [id, scaleSlot(aligned[i], family.scale)]))
}

/** The part of a file that is printed: all of its ink, or the square in the middle of that */
export function cutOf({ ink }: Pick<FamilyPicture, "ink">, square: boolean): Box {
  if (!square) return ink
  const edge = Math.min(ink.width, ink.height)
  return { left: ink.left + (ink.width - edge) / 2, top: ink.top + (ink.height - edge) / 2, width: edge, height: edge }
}

/** Size and height of a picture on the garment, in millimetres; `top` is below the collar */
export function printedMm(cut: Box, slot: GroupSlot): { width: number; height: number; top: number } {
  const { width_mm, height_mm, top_mm } = fitInSlot(cut, slot)
  return { width: width_mm, height: height_mm, top: top_mm }
}

/** The same in the units of the editor, whose origin is the corner of the print area and not the collar */
export function sceneBox(cut: Box, slot: GroupSlot, layout: EditorLayout, garment: GarmentMeasurements): Box {
  const { area } = layout
  const unit = layout.width / area.widthMm
  const { width, height, top } = printedMm(cut, slot)
  return {
    left: (area.widthMm / 2 - area.offsetXMm - width / 2) * unit,
    top: (collarMm(garment, layout.side) + top - area.topOffsetMm) * unit,
    width: width * unit,
    height: height * unit,
  }
}

/** Where the collar is in the editor's units, in the middle of the garment */
export function collarPoint(layout: EditorLayout, garment: GarmentMeasurements): { x: number; y: number; unit: number } {
  const { area } = layout
  const unit = layout.width / area.widthMm
  return { x: (area.widthMm / 2 - area.offsetXMm) * unit, y: (collarMm(garment, layout.side) - area.topOffsetMm) * unit, unit }
}

export const dpiOf = (cut: Box, slot: GroupSlot): number => cut.width / (printedMm(cut, slot).width / 25.4)
