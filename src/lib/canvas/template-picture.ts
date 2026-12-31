import type { GarmentColor } from "@tshirt-platform/shared"
import { DESIGN_FONTS, loadDesignFont } from "./fonts"
import { layLetters } from "./lettering-layout"
import { paintLetters, shapeOf, type LetteringLook } from "./lettering-paint"
import { inksFor, type TemplateLine } from "./templates"

interface Options {
  stale?: () => boolean
  /** Pixels across, for a canvas that is not on the page */
  size?: number
}

/**
 * Draws the top of the print area, 800 x 800 scene units, without starting an editor for it.
 * Returns how high each line came out, in the same units; null when it was not drawn
 */
export async function drawTemplate(
  canvas: HTMLCanvasElement,
  lines: TemplateLine[],
  fabric: Pick<GarmentColor, "hex" | "is_dark">,
  { stale, size }: Options = {}
): Promise<number[] | null> {
  const fonts = lines.map((line) => DESIGN_FONTS.find((f) => f.label === line.font) ?? DESIGN_FONTS[0])
  await Promise.all(fonts.map((f) => loadDesignFont(f.family, f.weight)))
  if (stale?.()) return null
  const sheet = document.createElement("canvas")
  const [ctx, pen] = [canvas.getContext("2d"), sheet.getContext("2d")]
  if (!ctx || !pen) return null
  // As many pixels as it is shown at: shrunk by the browser instead, small letters turn ragged
  canvas.width = canvas.height = size ?? Math.round(Math.min(800, Math.max(150, canvas.clientWidth * window.devicePixelRatio)))
  sheet.width = canvas.width
  sheet.height = canvas.height

  return lines.map((line, i) => {
    const look: LetteringLook = {
      ...inksFor(line, fabric),
      text: line.text,
      family: fonts[i].family,
      weight: fonts[i].weight,
      size: 100,
      align: "center",
      lineHeight: 1.05,
      spacing: line.spacing ?? 0,
      curve: line.curve ?? 0,
      worn: line.worn ?? false,
    }
    const layout = layLetters(pen, shapeOf(look))
    const scale = Math.min(line.width / layout.width, line.maxHeight ? line.maxHeight / layout.height : Infinity)
    // Each on a sheet of its own first: wear cuts through everything that is already there
    pen.clearRect(0, 0, sheet.width, sheet.height)
    pen.save()
    pen.scale(canvas.width / 800, canvas.width / 800)
    pen.translate(400 + (line.x ?? 0), line.y)
    pen.rotate(((line.angle ?? 0) * Math.PI) / 180)
    pen.scale(scale, scale)
    paintLetters(pen, look, layout)
    pen.restore()
    ctx.drawImage(sheet, 0, 0)
    return layout.height * scale
  })
}
