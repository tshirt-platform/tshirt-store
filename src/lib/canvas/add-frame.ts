import type { Field } from "@/lib/names/types"
import { t } from "@/lib/texts"
import { freeSpot, makeText, place, type Easel } from "./add"
import { defaultFont } from "./fonts"
import { describe, userObjects } from "./objects"

/** How tall the letters of a name and a number on a back are, in mm, for an area this wide; less on a smaller one */
const [NAME_MM, NUMBER_MM, FULL_WIDTH_MM] = [45, 203, 300]
/** Shares of the print area a sample may take */
const [WIDEST, TALLEST] = [0.9, 0.62]
const GAP = 0.45

/** Puts a sample on the shirt in whose place everyone gets their own name, or number */
export async function addFrame(easel: Easel, field: Field): Promise<void> {
  const { canvas, layout, color } = easel
  const line = { font: defaultFont().label, color: "ink" as const, width: layout.width, y: 0 }
  const text = await makeText({ ...line, text: field === "name" ? t("names.sample.name") : t("names.sample.number") }, easel)
  // Accents and tails make words taller; the size of a name is that of its plain capitals
  const capital = (await makeText({ ...line, text: "H" }, easel)).height
  const unitsPerMm = (layout.width / layout.area.widthMm) * Math.min(1, layout.area.widthMm / FULL_WIDTH_MM)
  const scaleFor = (mm: number) => (mm * unitsPerMm) / capital
  const most = Math.min((layout.width * WIDEST) / text.width, (layout.height * TALLEST) / text.height)
  text.scale(Math.min(scaleFor(field === "name" ? NAME_MM : NUMBER_MM), most))

  const nameRoom = scaleFor(NAME_MM) * capital * (1 + 2 * GAP)
  const others = userObjects(canvas).filter((o) => o.visible && describe(o, layout, color.hex).fills === null)
  const height = text.getScaledHeight()
  if (others.length > 0) {
    const spot = freeSpot(easel)
    if (height > spot.height * WIDEST) text.scale((text.scaleY * spot.height * WIDEST) / height)
    text.set({ top: spot.y })
  } else text.set({ top: field === "name" ? nameRoom / 2 : nameRoom + height / 2 })
  text.set({ fills: field })
  await place(easel, text)
}
