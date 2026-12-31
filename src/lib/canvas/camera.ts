import type { Canvas } from "fabric"
import { tween } from "@/lib/animate"
import { viewBounds, type EditorLayout } from "@/lib/print/editor-layout"

export interface Insets {
  left: number
  right: number
  top: number
  bottom: number
}

export interface Framing {
  /** Room taken by bars and panels, in screen pixels */
  insets: Insets
  /** The print area filling the free room (phones, small frames) instead of the whole garment */
  closeUp: boolean
}

type Rect = { left: number; top: number; width: number; height: number }
export type Viewport = { zoom: number; x: number; y: number }

const MARGIN = 14

/** Zoom and pan that put a scene rectangle in the middle of the free part of the screen */
export function frameRect(rect: Rect, screen: { width: number; height: number }, insets: Insets): Viewport {
  const width = Math.max(80, screen.width - insets.left - insets.right)
  const height = Math.max(80, screen.height - insets.top - insets.bottom)
  const zoom = Math.min((width - 2 * MARGIN) / rect.width, (height - 2 * MARGIN) / rect.height)
  return {
    zoom,
    x: insets.left + width / 2 - (rect.left + rect.width / 2) * zoom,
    y: insets.top + height / 2 - (rect.top + rect.height / 2) * zoom,
  }
}

/** A frame smaller than this share of the garment is too small to work on with the whole garment in view */
const LEAST_SHARE = 0.3
/** Cloth to show around a small frame, so it is clear where on the garment it lies */
const LEAST_WIDTH_MM = { phone: 130, desktop: 190 }
const PHONE = 1024

/** True for a chest logo and the like: the editor then starts close to the frame, on a desktop too */
export function isSmallFrame(layout: EditorLayout): boolean {
  const cloth = viewBounds(layout)
  return Math.max(layout.width / cloth.width, layout.height / cloth.height) < LEAST_SHARE
}

function closeUpRect(layout: EditorLayout, leastWidthMm: number): Rect {
  const { width, height, area } = layout
  const missing = leastWidthMm - area.widthMm
  if (!isSmallFrame(layout) || missing <= 0) return { left: 0, top: 0, width, height }
  const pad = (missing / 2 / area.widthMm) * width
  return { left: -pad, top: -pad, width: width + 2 * pad, height: height + 2 * pad }
}

export function viewportFor(layout: EditorLayout, screen: { width: number; height: number }, framing: Framing): Viewport {
  const least = screen.width < PHONE ? LEAST_WIDTH_MM.phone : LEAST_WIDTH_MM.desktop
  return frameRect(framing.closeUp ? closeUpRect(layout, least) : viewBounds(layout), screen, framing.insets)
}

const moving = new WeakMap<Canvas, () => void>()

/** Moves the camera there; at once the first time and while the window is resized */
export function aimCamera(canvas: Canvas, layout: EditorLayout, framing: Framing, animate: boolean): void {
  const to = viewportFor(layout, { width: canvas.getWidth(), height: canvas.getHeight() }, framing)
  const [zoom, , , , x, y] = canvas.viewportTransform
  moving.get(canvas)?.()
  const place = (t: number) => {
    const at = (a: number, b: number) => a + (b - a) * t
    const k = at(zoom, to.zoom)
    canvas.setViewportTransform([k, 0, 0, k, at(x, to.x), at(y, to.y)])
  }
  if (animate) moving.set(canvas, tween(280, place))
  else place(1)
}
