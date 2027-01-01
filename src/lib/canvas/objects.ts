import type { Canvas, FabricImage, FabricObject, FabricText } from "fabric"
import type { GarmentColor } from "@tshirt-platform/shared"
import { contrastRatio, inkOn, isLowContrast, MIN_TEXT_CONTRAST, normalizeHex } from "@/lib/print/contrast"
import { effectiveDpi, type EditorLayout } from "@/lib/print/editor-layout"
import { inkInfo, type InkInfo } from "./ink-check"
import type { Lettering } from "./lettering"
import type { LetteringStyle } from "./lettering-paint"
import { isUserObject, isWithinPrintArea } from "./constraints"

/** What the panels need to know about one object. A plain copy, renewed after every change */
export interface ObjectInfo {
  id: number
  kind: "text" | "image" | "other"
  label: string
  widthCm: number
  heightCm: number
  angle: number
  hidden: boolean
  locked: boolean
  outside: boolean
  /** Widest it can print and stay sharp, in cm; null when any size will do */
  sharpCm: number | null
  /** Only for products with limits on colours and lines */
  ink: InkInfo | null
  src: string | null
  /** Drawn by AI */
  drawn: boolean
  text: { content: string; family: string; color: string | null; align: string; fades: boolean; style: LetteringStyle | null } | null
}

type Custom = FabricObject & { label?: string; vector?: boolean; drawn?: boolean }

/** A `drawn` picture is drawn again at print size once it is ordered, which makes up for this much enlarging */
const REDRAW_GAIN = 2
/** tshirt-render redraws nothing larger */
export const MAX_REDRAWN_PIXELS = 1_700_000

const ids = new WeakMap<object, number>()
let lastId = 0
export function idOf(obj: object): number {
  const known = ids.get(obj)
  if (known) return known
  ids.set(obj, ++lastId)
  return lastId
}

export const isText = (obj: FabricObject): obj is FabricText => "text" in obj
/** Text from before letterings existed has no styles to change */
export const isLettering = (obj: FabricObject): obj is Lettering => obj.type === "lettering"
export const isImage = (obj: FabricObject): obj is FabricImage => obj.type === "image"

const cmPerUnit = (layout: EditorLayout) => layout.area.widthMm / layout.width / 10

/** The colour that has to show up against the cloth by itself; null when a band or an outline carries the words */
export function bareInk(obj: FabricText): string | null {
  const fill = normalizeHex(obj.fill)
  if (!fill || !isLettering(obj)) return fill
  const rim = normalizeHex(obj.outline)
  return obj.band || (rim && contrastRatio(fill, rim) >= MIN_TEXT_CONTRAST) ? null : fill
}

/** Words in nearly the colour of the band behind them, on any garment */
export const lostOnBand = (obj: FabricText): boolean => isLettering(obj) && obj.band !== "" && isLowContrast(obj.fill, obj.band)

const fades = (obj: FabricText, garmentHex: string): boolean =>
  lostOnBand(obj) || isLowContrast(bareInk(obj), garmentHex)

/** Gives words that cannot be read the ink that can */
export function mendInk(obj: FabricObject, color: GarmentColor): void {
  const onLightBand = isLettering(obj) && obj.band && contrastRatio(obj.band, "#141414") >= MIN_TEXT_CONTRAST
  obj.set({ fill: isLettering(obj) && obj.band ? (onLightBand ? "#141414" : "#FFFFFF") : inkOn(color).hex })
}

const needsInkInfo = ({ limits }: EditorLayout) => limits.minLineMm !== null || limits.maxColors !== null

/** How fine a picture comes out in print; null for one that is sharp at any size */
export function printedDpi(img: FabricImage, layout: EditorLayout): number | null {
  const { vector, drawn } = img as FabricImage & Custom
  return vector ? null : effectiveDpi(img.scaleX, layout) * (drawn ? REDRAW_GAIN : 1)
}

export function describe(obj: FabricObject, layout: EditorLayout, garmentHex: string): ObjectInfo {
  const cm = cmPerUnit(layout)
  const { label, drawn } = obj as Custom
  const base = {
    id: idOf(obj),
    widthCm: obj.getScaledWidth() * cm,
    heightCm: obj.getScaledHeight() * cm,
    angle: Math.round(((obj.angle + 540) % 360) - 180),
    hidden: !obj.visible,
    locked: !obj.selectable,
    outside: !isWithinPrintArea(obj, layout),
    sharpCm: null,
    ink: needsInkInfo(layout) ? inkInfo(obj, cm * 10) : null,
    src: null,
    drawn: false,
    text: null,
  }
  if (isText(obj)) {
    const content = obj.text
    return {
      ...base,
      kind: "text",
      label: content.replace(/\s+/g, " ").trim() || "Chữ trống",
      text: {
        content,
        family: obj.fontFamily,
        color: normalizeHex(obj.fill),
        align: obj.textAlign,
        fades: fades(obj, garmentHex),
        style: isLettering(obj)
          ? { curve: obj.curve, spacing: obj.charSpacing, outline: obj.outline, block: obj.block, band: obj.band, worn: obj.worn }
          : null,
      },
    }
  }
  if (isImage(obj)) {
    const dpi = printedDpi(obj, layout)
    const sharp = dpi === null ? null : (base.widthCm * dpi) / layout.limits.minImageDpi
    return { ...base, kind: "image", label: label || "Ảnh", src: obj.getSrc(), drawn: drawn === true, sharpCm: sharp }
  }
  return { ...base, kind: "other", label: label || "Hình" }
}

export const userObjects = (canvas: Canvas): FabricObject[] => canvas.getObjects().filter(isUserObject)

export const findObject = (canvas: Canvas, id: number): FabricObject | undefined =>
  userObjects(canvas).find((o) => idOf(o) === id)

/** Words are typed in the panel, which also works with a phone keyboard. Fabric's own typing would bypass it */
export function typedInPanel(obj: FabricObject): void {
  if (isText(obj) && "editable" in obj) obj.editable = false
}

/** Sizes an object without undoing a stretch it was saved with */
export const setScale = (obj: FabricObject, scaleX: number) =>
  obj.set({ scaleX, scaleY: (scaleX * obj.scaleY) / obj.scaleX })

/** Tells listeners (history, panels) that an object was changed from code */
export function changed(canvas: Canvas, target: FabricObject, done = true): void {
  target.setCoords()
  canvas.requestRenderAll()
  if (done) canvas.fire("object:modified", { target })
  else canvas.fire("object:scaling", { target } as never)
}

/** Runs a change that keeps the object's middle where it is */
function aroundCentre(obj: FabricObject, change: () => void): void {
  const centre = obj.getCenterPoint()
  change()
  obj.setPositionByOrigin(centre, "center", "center")
}

export function setWidthCm(obj: FabricObject, widthCm: number, layout: EditorLayout): void {
  aroundCentre(obj, () => setScale(obj, widthCm / cmPerUnit(layout) / obj.width))
}

export const setAngle = (obj: FabricObject, angle: number) =>
  aroundCentre(obj, () => obj.set({ angle: Math.abs(angle) < 3 ? 0 : angle }))

export const setTextProps = (obj: FabricText, props: Partial<Pick<FabricText, "text" | "fill" | "textAlign">>) =>
  aroundCentre(obj, () => {
    obj.set(props)
    obj.initDimensions()
  })

/** Changes how a lettering is drawn. Its letters keep their size, whatever is put around them */
export const setStyle = (obj: Lettering, { spacing, ...style }: Partial<LetteringStyle>) =>
  aroundCentre(obj, () => obj.set({ ...style, ...(spacing === undefined ? {} : { charSpacing: spacing }) }))

/** Another font at the same printed width, so the design keeps its proportions */
export function setFont(obj: FabricText, family: string, weight: number): void {
  aroundCentre(obj, () => {
    const width = obj.getScaledWidth()
    obj.set({ fontFamily: family, fontWeight: weight, fontStyle: "normal" })
    obj.initDimensions()
    setScale(obj, width / obj.width)
  })
}

/** Moves an object into the print area, smaller first if it cannot fit */
export function bringInside(obj: FabricObject, layout: EditorLayout): void {
  const box = obj.getBoundingRect()
  const fit = Math.min(1, layout.width / box.width, layout.height / box.height)
  if (fit < 1) aroundCentre(obj, () => setScale(obj, obj.scaleX * fit * 0.98))
  const { left, top, width, height } = obj.getBoundingRect()
  obj.set({
    left: obj.left + Math.max(0, -left) - Math.max(0, left + width - layout.width),
    top: obj.top + Math.max(0, -top) - Math.max(0, top + height - layout.height),
  })
}

/** One step up or down among the customer's own objects; the frame is not one of them */
export function shiftObject(canvas: Canvas, obj: FabricObject, step: 1 | -1): boolean {
  const own = userObjects(canvas)
  const other = own[own.indexOf(obj) + step]
  if (!other) return false
  return canvas.moveObjectTo(obj, canvas.getObjects().indexOf(other))
}
