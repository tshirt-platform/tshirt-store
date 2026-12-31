import { MOCKUP_AREA, isDarkCloth } from "@tshirt-platform/shared"
import type { OrderedShirt } from "@/lib/workshop/order/scene"
import type { TrackedItem, TrackedJob } from "./api"

const DESIGN_URL = /\/designs\/([A-Za-z0-9-]{8,64})\/(front|back)\.(?:jpg|png)$/
const [WIDTH, HEIGHT] = [700, Math.round((700 * MOCKUP_AREA.heightMm) / MOCKUP_AREA.widthMm)]
/** There are five machines to show them at */
const MOST = 5

type Design = TrackedItem["designs"][number]
export type Bought = Pick<TrackedItem, "designs" | "garment">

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
    x: (1 - width) / 2 + (print.offset_x_mm ?? 0) / MOCKUP_AREA.widthMm,
    // A bag is printed higher up than any shirt
    y: Math.max(0, (print.top_mm - MOCKUP_AREA.topOffsetMm[print.side]) / MOCKUP_AREA.heightMm),
    width,
    height: print.height_mm / MOCKUP_AREA.heightMm,
  }
}

/** What the shop is making: without the sides whose printing was cancelled, and the shirts left with none */
export function boughtOf(items: TrackedItem[], jobs: TrackedJob[]): Bought[] {
  return items.flatMap(({ id, designs, garment }) => {
    const own = jobs.filter((j) => j.order_item_id === id)
    if (own.length > 0 && own.every((j) => j.status === "cancelled")) return []
    const dropped = own.filter((j) => j.status === "cancelled").map((j) => j.side)
    return [{ garment, designs: designs.filter((d) => !dropped.includes(d.side)) }]
  })
}

const designOf = ({ designs }: Bought) => designs.find((d) => d.side === "front") ?? designs[0]

function sheet(): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  ;[canvas.width, canvas.height] = [WIDTH, HEIGHT]
  return canvas
}

/** The shirt in its own colour, with nothing on it yet. An unknown colour is shown as white */
function blank(item: Bought): OrderedShirt {
  const hex = item.garment?.color_hex
  const cloth = hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#ffffff"
  return { cloth, dark: isDarkCloth(cloth), art: sheet(), onBack: designOf(item)?.side === "back" }
}

async function printed(item: Bought): Promise<OrderedShirt> {
  const shirt = blank(item)
  const design = designOf(item)
  const url = design && artworkUrl(design.image_url)
  const res = url ? await fetch(url) : null
  if (!res?.ok) return shirt
  const picture = await createImageBitmap(await res.blob())
  const { x, y, width, height } = printRect(design.print)
  shirt.art.getContext("2d")?.drawImage(picture, x * WIDTH, y * HEIGHT, width * WIDTH, height * HEIGHT)
  picture.close()
  return shirt
}

/** The order's shirts, unprinted: known at once, and all there is when a print cannot be read */
export const blankShirts = (items: Bought[]): OrderedShirt[] => items.slice(0, MOST).map(blank)

/** The same shirts with their prints on */
export const printedShirts = (items: Bought[]): Promise<OrderedShirt[]> =>
  Promise.all(items.slice(0, MOST).map((item) => printed(item).catch(() => blank(item))))
