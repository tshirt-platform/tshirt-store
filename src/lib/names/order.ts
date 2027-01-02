import type { DesignSide, GroupMember } from "@tshirt-platform/shared"
import type { GroupItem } from "@/lib/cart/api"
import { exportArtworkPng } from "@/lib/design/export"
import { renderFlatPreview } from "@/lib/design/flat-preview"
import { buildCartMetadata, type SideExport, type UploadedSide } from "@/lib/design/save"
import { newDesignId, uploadDesignFile, uploadDesignScene } from "@/lib/design/upload"
import { ShownError } from "@/lib/errors"
import { findVariant } from "@/lib/product/variants"
import { isSizeAvailable, type GarmentContext } from "@/lib/print/garment"
import { t } from "@/lib/texts"
import { fieldsIn, filledRows, wordsOf } from "./fields"
import { openFiller } from "./fill"
import type { Field, NameList, Words } from "./types"

/** Editor units to pixels for the picture in the cart */
const SHOWN_SCALE = 1.5

/** Files sent already, so that a second try goes on where the first broke off */
export type SentNames = Map<string, string>

interface Order {
  groupId: string
  list: NameList
  garment: GarmentContext
  sides: Pick<SideExport, "side" | "json" | "layout">[]
  fields: Field[]
  /** The picture of a side that is the same for everyone */
  pictureOf: (side: DesignSide) => Promise<Blob>
  sent: SentNames
  onDone: (count: number) => void
}

/**
 * Makes and sends the print file of every piece, one after the other: several at once are more than a phone can hold.
 * All pieces share one scene, the one with the sample in it, from which the group is opened again.
 */
export async function namesGroup({ groupId, list, garment, sides, fields, pictureOf, sent, onDone }: Order): Promise<GroupItem[]> {
  const once = async (key: string, send: () => Promise<string>): Promise<string> => {
    const url = sent.get(key) ?? (await send())
    sent.set(key, url)
    return url
  }
  const open = new Map<DesignSide, Awaited<ReturnType<typeof openFiller>>>()

  async function filesOf({ side, json, layout }: Order["sides"][number], words: Words): Promise<UploadedSide> {
    const own = fieldsIn(json)
    const jsonUrl = await once(`${side} scene`, () => uploadDesignScene(json, { designId: newDesignId(), side }))
    const print = JSON.stringify([side, ...own.map((f) => words[f])])
    const shown = JSON.stringify([print, garment.color.name])
    if (sent.has(print) && sent.has(shown)) return { side, jsonUrl, pngUrl: sent.get(print) ?? "", previewUrl: sent.get(shown) ?? "" }

    const filler = open.get(side) ?? (await openFiller(json, layout))
    open.set(side, filler)
    const [tooWide] = filler.fill(words)
    if (tooWide) throw new ShownError(t("names.problem.wide", { text: words[tooWide] ?? "" }))
    const ref = { designId: newDesignId(), side }
    const pngUrl = await once(print, async () => uploadDesignFile(await exportArtworkPng(filler.canvas, layout), { ...ref, kind: "png" }))
    const previewUrl = await once(shown, async () => {
      const picture = own.length === 0 ? await pictureOf(side) : await renderFlatPreview(layout, garment.color, await exportArtworkPng(filler.canvas, layout, SHOWN_SCALE))
      return uploadDesignFile(picture, { ...ref, kind: "jpg" })
    })
    return { side, jsonUrl, pngUrl, previewUrl }
  }

  try {
    const items: GroupItem[] = []
    for (const [i, row] of filledRows(list).entries()) {
      const variant = row.size ? findVariant(garment.variants, garment.color.name, row.size) : null
      if (!row.size || !variant || !isSizeAvailable(garment, row.size)) throw new ShownError(t("names.unfinished"))
      const words = wordsOf(row, fields, list.capitals)
      const uploaded: UploadedSide[] = []
      for (const side of sides) uploaded.push(await filesOf(side, words))
      const group: GroupMember = {
        id: groupId, kind: "names", label: list.label.trim() || null, no: i + 1, member: null, print_name: words.name, print_number: words.number,
      }
      items.push({ variant_id: variant.id, quantity: 1, metadata: { ...buildCartMetadata({ ...garment, size: row.size, variantId: variant.id }, uploaded), group } })
      onDone(i + 1)
    }
    return items
  } finally {
    for (const filler of open.values()) filler.dispose()
  }
}
