import { MOCKUP_AREA, isDarkCloth } from "@tshirt-platform/shared"
import type { TrackedItem } from "./api"
import type { Outfit } from "@/lib/workshop/scene"

const DESIGN_URL = /\/designs\/([A-Za-z0-9-]{8,64})\/(front|back)\.(?:jpg|png)$/
const [WIDTH, HEIGHT] = [700, Math.round((700 * MOCKUP_AREA.heightMm) / MOCKUP_AREA.widthMm)]

type Design = TrackedItem["designs"][number]
type Bought = Pick<TrackedItem, "designs" | "garment">

/** Our own small copy of a print file. Null for a picture that is not one of our designs */
export function artworkUrl(imageUrl: string): string | null {
  const match = DESIGN_URL.exec(new URL(imageUrl, "http://placeholder.invalid").pathname)
  return match ? `/api/design-art/${match[1]}/${match[2]}` : null
}

/** Where the print lies on the sheet a full T-shirt print fills, in shares of it */
export function printRect(print: Design["print"]) {
  if (!print) return { x: 0, y: 0, width: 1, height: 1 }
  const width = print.width_mm / MOCKUP_AREA.widthMm
  return {
    x: (1 - width) / 2,
    y: (print.top_mm - MOCKUP_AREA.topOffsetMm[print.side]) / MOCKUP_AREA.heightMm,
    width,
    height: print.height_mm / MOCKUP_AREA.heightMm,
  }
}

async function outfitOf({ designs, garment }: Bought): Promise<Outfit | null> {
  const design = designs.find((d) => d.side === "front") ?? designs[0]
  const url = design && artworkUrl(design.image_url)
  const hex = garment?.color_hex
  if (!url || !hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null
  const res = await fetch(url)
  if (!res.ok) return null
  const picture = await createImageBitmap(await res.blob())
  const art = document.createElement("canvas")
  ;[art.width, art.height] = [WIDTH, HEIGHT]
  const { x, y, width, height } = printRect(design.print)
  art.getContext("2d")?.drawImage(picture, x * WIDTH, y * HEIGHT, width * WIDTH, height * HEIGHT)
  picture.close()
  return { cloth: hex, dark: isDarkCloth(hex), art }
}

/** The shirts of an order as they come out of the works. One that cannot be read is left out */
export async function loadOutfits(items: Bought[]): Promise<Outfit[]> {
  const made = await Promise.all(items.slice(0, 5).map((item) => outfitOf(item).catch(() => null)))
  return made.filter((o): o is Outfit => o !== null)
}
