import type { DesignSide, GroupSlot } from "@tshirt-platform/shared"
import { memberOf } from "@/lib/cart/groups"
import { readDesign, type CartLine } from "@/lib/cart/line-item"
import { fetchDesignScene } from "@/lib/design/upload"
import type { GarmentContext } from "@/lib/print/garment"
import { MIN_SCALE, slotsFor } from "./place"
import { readPicture } from "./read-picture"
import type { Family, FamilyPicture, Person } from "./types"

interface SavedImage {
  type?: string
  src?: string
  label?: string
  cropX?: number
  cropY?: number
  width?: number
  height?: number
}

/** The picture out of the scene its piece was saved with */
async function pictureFrom(jsonUrl: string): Promise<FamilyPicture | null> {
  const { objects = [] } = JSON.parse(await fetchDesignScene(jsonUrl)) as { objects?: SavedImage[] }
  const image = objects.find((o) => o.type?.toLowerCase() === "image" && o.src)
  if (!image?.src || !image.width || !image.height) return null
  const blob = await (await fetch(image.src)).blob()
  URL.revokeObjectURL(image.src)
  return readPicture(blob, image.label ?? "", { left: image.cropX ?? 0, top: image.cropY ?? 0, width: image.width, height: image.height })
}

/** How much smaller than they could be the pictures were ordered */
function scaleFrom(slots: Map<string, GroupSlot | undefined>, family: Family, garments: GarmentContext[]): number {
  const [[id, full] = ["", undefined]] = slotsFor({ ...family, scale: 1 }, garments) ?? []
  const slot = slots.get(id)
  const scale = slot && full ? slot.width_mm / full.width_mm : 1
  return Math.min(1, Math.max(MIN_SCALE, Math.round(scale * 100) / 100))
}

/** A group in the cart as it was put together; null when the cart has no such group. Fails when a picture cannot be had */
export async function familyFromCart(lines: CartLine[], groupId: string, garments: GarmentContext[]): Promise<Family | null> {
  const own = lines.flatMap((line) => {
    const member = memberOf(line)
    const design = readDesign(line)
    return member?.id === groupId && member.kind === "pictures" && design && line.product_id ? [{ member, design, line }] : []
  }).sort((a, b) => a.member.no - b.member.no)
  if (own.length === 0) return null
  const people = await Promise.all(own.map(async ({ member, design, line }): Promise<Person[]> => {
    const person = { name: member.member ?? "", productId: line.product_id ?? "", color: design.garment?.color_name ?? "", size: design.garment?.size ?? null }
    const picture = await pictureFrom(design.designs[0].json_url)
    // Two of the same are two people here, each with a file of their own to replace
    return Array.from({ length: line.quantity }, (_, i) => ({
      ...person, key: crypto.randomUUID(), picture: picture && (i === 0 ? picture : { ...picture, url: URL.createObjectURL(picture.blob) }),
    }))
  }))
  const side: DesignSide = own[0].design.designs[0].side
  // The pictures come back as they were cut, so there is nothing left to cut
  const family: Family = { groupId, label: own[0].member.label ?? "", side, scale: 1, square: false, people: people.flat() }
  return { ...family, scale: scaleFrom(new Map(own.map((o) => [o.line.product_id ?? "", o.member.slots?.[side]])), family, garments) }
}
