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
  /** The print area filling the free room (phones) instead of the whole shirt */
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

export function viewportFor(layout: EditorLayout, screen: { width: number; height: number }, framing: Framing): Viewport {
  const rect = framing.closeUp ? { left: 0, top: 0, width: layout.width, height: layout.height } : viewBounds(layout)
  return frameRect(rect, screen, framing.insets)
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
