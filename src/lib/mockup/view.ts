import type { Mesh } from "./mesh"
import type { Mockup, View } from "./types"

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))

export interface Camera {
  zoom: number
  /** What the view is centred on, 0..1 of the photo */
  x: number
  y: number
}

export const restingCamera = (m: Mockup): Camera => ({ zoom: 1, x: m.focus[0], y: m.focus[1] })

/** The part of a photo that covers a frame of this shape, kept inside the photo */
export function cropTo(m: Mockup, frameWidth: number, frameHeight: number, camera: Camera): View {
  const [frame, photo] = [frameWidth / frameHeight, m.width / m.height]
  const w = (frame > photo ? 1 : frame / photo) / camera.zoom
  const h = (frame > photo ? photo / frame : 1) / camera.zoom
  return { x: clamp(camera.x - w / 2, 0, 1 - w), y: clamp(camera.y - h / 2, 0, 1 - h), w, h }
}

/** How far a dragged camera may go before the crop would leave the photo */
export function holdInside(camera: Camera, view: View): Camera {
  return {
    ...camera,
    x: clamp(camera.x, view.w / 2, 1 - view.w / 2),
    y: clamp(camera.y, view.h / 2, 1 - view.h / 2),
  }
}

const PRINT_SHARE_WHEN_ZOOMED = 1 / 1.5

/** Close up on the design. `middle` is its vertical centre on the mockup area, 0..1 */
export function closeUp(m: Mockup, frameWidth: number, frameHeight: number, middle: number): Camera {
  const mesh: Mesh = m.mesh
  const [top, bottom] = [mesh[0][1], mesh[3][1]]
  const t = clamp(middle, 0, 1)
  const printWidth = (mesh[0][2][0] - mesh[0][0][0]) / 1000
  const visible = cropTo(m, frameWidth, frameHeight, restingCamera(m)).w
  return {
    zoom: Math.max(1.6, (visible / printWidth) * PRINT_SHARE_WHEN_ZOOMED),
    x: (top[0] + (bottom[0] - top[0]) * t) / 1000,
    y: ((top[1] + (bottom[1] - top[1]) * t) / 1000) * (m.width / m.height),
  }
}
