import type { GarmentDrawing, ShirtType } from "@tshirt-platform/shared"
import { bend } from "./garment-bend"
import { drawTrim, type Trim, type TrimLine } from "./garment-trim"

export interface DrawnGarment {
  type: ShirtType
  drawing: GarmentDrawing
  /** The back of the garment, seen through the neck hole in front of it; null when there is nothing to see */
  behind: string | null
}

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Filters work on this much and no more; the default would be thousands of pixels nobody sees */
const REGION = "@region"
const regionOf = ({ left, top, width, height }: Box) =>
  `filterUnits="userSpaceOnUse" x="${left - 60}" y="${top - 60}" width="${width + 120}" height="${height + 120}"`

/** Rounds the corners of the outline: blurred, then cut off sharp again */
const CUT = `<filter id="cut" ${REGION}><feGaussianBlur stdDeviation="5"/><feComponentTransfer><feFuncA type="linear" slope="5" intercept="-2"/></feComponentTransfer></filter>`
const blur = (id: string, by: number) => `<filter id="${id}" ${REGION}><feGaussianBlur stdDeviation="${by}"/></filter>`

const EVERYWHERE = "M-2000-2000H2000V2000H-2000Z"
const shapes = (paths: string[]) => paths.map((d) => `<path d="${d}"/>`).join("")

/** Each piece of cloth: dark towards its edges, and throwing a soft shadow on the pieces under it */
function volume(pieces: string[]): { defs: string; body: string } {
  const defs = pieces.map((d, i) => `<clipPath id="in${i}"><path d="${d}"/></clipPath><clipPath id="out${i}"><path d="${EVERYWHERE}${d}" clip-rule="evenodd"/></clipPath>`)
  const body = pieces.reduce((under, d, i) => {
    const rim = `<g clip-path="url(#in${i})"><path d="${EVERYWHERE}${d}" fill-rule="evenodd" filter="url(#wide)" opacity=".34"/><path d="${d}" fill="none" stroke="#000" stroke-width="6" filter="url(#thin)" opacity=".4"/></g>`
    const cast = i ? `<path d="${d}" transform="translate(2 9)" filter="url(#mid)" opacity=".4"/>` : ""
    // What lies on top hides the shading of what is under it
    return `<g clip-path="url(#out${i})">${under}${cast}</g>${rim}`
  }, "")
  return { defs: defs.join(""), body }
}

/** Brackets and quotes too, or the address would end early inside url() in a style */
const asDataUrl = (svg: string) =>
  `data:image/svg+xml,${encodeURIComponent(svg).replace(/[()']/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`

const line = ({ d, width, opacity, dash, soft }: TrimLine, colour: string, shift = 0) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"${dash ? ` stroke-dasharray="${dash}"` : ""}${soft ? ` filter="url(#thin)"` : ""}${shift ? ` transform="translate(${shift} ${shift})"` : ""}/>`

const bent = ({ lines, hollows, details }: Trim): Trim => ({ lines: lines.map((l) => ({ ...l, d: bend(l.d) })), hollows: hollows.map(bend), details })

/**
 * The layers of a drawn garment as pictures: what the photographed shirt has as files. `shade` and `light`
 * run past the edge of the cloth and have to be cut off with `mask`.
 */
export function garmentLayers({ type, drawing, behind }: DrawnGarment, box: Box, size: { width: number; height: number }) {
  const trim = bent(drawTrim(type, drawing))
  const neck = behind && bend(behind)
  const pieces = [...(neck ? [neck] : []), ...drawing.cloth.map(bend)]
  const { defs, body } = volume(pieces)
  const picture = (definitions: string, content: string) =>
    asDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="${box.left} ${box.top} ${box.width} ${box.height}"><defs>${definitions.replaceAll(REGION, regionOf(box))}</defs>${content}</svg>`
    )
  // The inside of the neck lies in the shade of the front
  const inside = neck ? `<path d="${neck}" opacity=".32"/>` : ""
  const cloth = shapes(pieces)
  return {
    shadow: picture(CUT + blur("far", 13), `<g transform="translate(5 14)" filter="url(#far)" opacity=".42"><g filter="url(#cut)">${cloth}</g></g>`),
    mask: picture(CUT, `<g filter="url(#cut)">${cloth}</g>`),
    shade: picture(
      blur("wide", 20) + blur("mid", 9) + blur("thin", 2) + defs,
      `<g>${inside && `<g clip-path="url(#out1)"><g clip-path="url(#out2)"><g clip-path="url(#out3)">${inside}</g></g></g>`}${body}${trim.hollows
        .map((d, i) => `<clipPath id="hollow${i}"><path d="${d}"/></clipPath><g clip-path="url(#hollow${i})"><path d="${d}" opacity=".36"/><path d="${EVERYWHERE}${d}" transform="translate(6 14)" fill-rule="evenodd" filter="url(#wide)" opacity=".6"/></g>`)
        .join("")}${trim.lines.map((l) => line(l, "#000")).join("")}</g>`
    ),
    light: picture(
      blur("thin", 1.4),
      `<g>${pieces.map((d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="4" filter="url(#thin)" opacity=".5"/>`).join("")}${trim.lines.map((l) => line(l, "#fff", 2)).join("")}</g>`
    ),
    details: trim.details ? picture("", trim.details) : null,
  }
}
