import type { GroupMember } from "@tshirt-platform/shared"
import type { GroupItem } from "@/lib/cart/api"
import { buildCartMetadata, type UploadedSide } from "@/lib/design/save"
import { uploadSides } from "@/lib/design/upload-sides"
import { ShownError } from "@/lib/errors"
import { unitPrice, type GarmentContext } from "@/lib/print/garment"
import { priceOf } from "@/lib/product/choice"
import { t } from "@/lib/texts"
import { exportPiece } from "./export"
import { garmentFor, slotsFor } from "./place"
import { missingFor } from "./problems"
import type { Family } from "./types"

/** What was sent already, by what it shows. People with the same picture on the same garment share files, and a second try goes on where the first broke off */
export type SentFiles = Map<string, UploadedSide[]>

/** Makes and sends the files one after the other: several print files at once are more than a phone can hold */
export async function groupItems(
  family: Family, garments: GarmentContext[], sent: SentFiles, onDone: (count: number) => void
): Promise<GroupItem[]> {
  const slots = slotsFor(family, garments)
  const items: GroupItem[] = []
  for (const [i, person] of family.people.entries()) {
    const garment = garmentFor(person, garments)
    const slot = slots?.get(person.productId)
    const { picture } = person
    if (!garment?.variantId || !slot || !picture || missingFor(person, garment)) throw new ShownError(t("family.error.unfinished"))
    const key = JSON.stringify([picture.url, garment.productId, garment.color.name, family.side, family.square, slot])
    const files = sent.get(key) ?? await (async () => {
      const { png, json, preview } = await exportPiece(picture, garment, family.side, slot, family.square)
      return uploadSides([{ side: family.side, png, json }], async () => preview)
    })()
    sent.set(key, files)
    const group: GroupMember = {
      id: family.groupId, kind: "pictures", label: family.label.trim() || null, no: i + 1, member: person.name.trim() || null,
      print_name: null, print_number: null, slots: { [family.side]: slot },
    }
    items.push({ variant_id: garment.variantId, quantity: 1, metadata: { ...buildCartMetadata(garment, files), group } })
    onDone(i + 1)
  }
  return items
}

/** What the group costs before a discount by quantity; `from` while a size is missing. Null when a price is not known */
export function familyPrice(family: Family, garments: GarmentContext[]): { total: number; from: boolean } | null {
  let [total, from] = [0, false]
  for (const person of family.people) {
    const garment = garmentFor(person, garments)
    const price = garment && (garment.variantId ? { amount: unitPrice(garment), from: false } : priceOf(garment))
    if (!price || price.amount === null) return null
    total += price.amount
    from ||= price.from
  }
  return { total, from }
}
