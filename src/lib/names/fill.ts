import type { FabricObject, StaticCanvas } from "fabric"
import { isUserObject } from "@/lib/canvas/constraints"
import type { Lettering } from "@/lib/canvas/lettering"
import { isLettering } from "@/lib/canvas/objects"
import { prepareScene } from "@/lib/canvas/scene"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { isField } from "./fields"
import type { Field, Words } from "./types"

/** Words that are too wide are set smaller, all others stay as large as the sample. Smaller than this looks like a mistake */
const SMALLEST = 0.6
/** Kept free on both sides, as a share of the width of the print area */
const MARGIN = 0.02

export type Filled = Lettering & { fills: Field }
const isFilled = (obj: FabricObject): obj is Filled => isLettering(obj) && isField((obj as FabricObject & { fills?: unknown }).fills)

/** How far the baseline is below the middle of the words, in units of the scene */
const baseline = (obj: Lettering): number => obj.baseline() * obj.scaleY

export interface Filler {
  canvas: StaticCanvas
  /** Puts these words in the design. Returns what is too wide for it */
  fill: (words: Words) => Field[]
  dispose: () => void
}

/** A side of a design, ready to take one person's words after another's */
export async function openFiller(json: string, layout: EditorLayout): Promise<Filler> {
  const fabric = await import("fabric")
  await prepareScene(json)
  const canvas = new fabric.StaticCanvas(undefined, { width: layout.width, height: layout.height, enableRetinaScaling: false, renderOnAddRemove: false })
  await canvas.loadFromJSON(json)
  const samples = canvas.getObjects().filter(isUserObject).filter(isFilled).map((obj) => ({
    obj, scaleX: obj.scaleX, scaleY: obj.scaleY, centre: obj.getCenterPoint(), base: baseline(obj), shown: obj.visible,
    wide: obj.getBoundingRect().width,
  }))

  function fill(words: Words): Field[] {
    const tooWide = new Set<Field>()
    for (const { obj, scaleX, scaleY, centre, base, shown, wide } of samples) {
      const text = words[obj.fills]
      obj.set({ visible: shown && text !== null })
      if (!text) continue
      obj.set({ text, scaleX, scaleY })
      obj.initDimensions()
      // As wide as the sample may be anywhere, even where it was put over the edge on purpose
      const room = Math.max(wide, 2 * Math.min(centre.x, layout.width - centre.x) - 2 * MARGIN * layout.width)
      const fit = Math.min(1, room / obj.getBoundingRect().width)
      if (fit < SMALLEST) tooWide.add(obj.fills)
      const k = Math.max(fit, SMALLEST)
      obj.set({ scaleX: scaleX * k, scaleY: scaleY * k })
      // On the same line whatever accents there are
      const down = base - baseline(obj)
      const turn = (obj.angle * Math.PI) / 180
      obj.setPositionByOrigin(new fabric.Point(centre.x - Math.sin(turn) * down, centre.y + Math.cos(turn) * down), "center", "center")
      obj.setCoords()
    }
    return [...tooWide]
  }

  return { canvas, fill, dispose: () => void canvas.dispose() }
}
