import { sideHasContent } from "@/lib/design/save"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { loadSceneFonts } from "./fonts"

const SCALE = 0.65
const MOST_PIXELS = 1_000_000

/** A small picture of one side, drawn apart from the canvas being worked on. Null for an empty side */
export async function renderSideOffscreen(json: string | null, layout: EditorLayout): Promise<HTMLCanvasElement | null> {
  if (!json || !sideHasContent(json)) return null
  const fabric = await import("fabric")
  await Promise.all([loadSceneFonts(json), import("./lettering")])
  const canvas = new fabric.StaticCanvas(undefined, {
    width: layout.width,
    height: layout.height,
    enableRetinaScaling: false,
    renderOnAddRemove: false,
  })
  try {
    await canvas.loadFromJSON(json)
    return canvas.toCanvasElement(Math.min(SCALE, Math.sqrt(MOST_PIXELS / (layout.width * layout.height))))
  } finally {
    void canvas.dispose()
  }
}
