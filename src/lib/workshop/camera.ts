import type * as THREE from "three"
import type { Gaze } from "./acting"
import { ease, type Keys } from "./timeline"

const AIM: Keys = [
  [0, 0.28], [1, 0.28], [1.6, 1.2], [2.6, 3.7], [4.4, 3.7], [5.4, 7.5], [8.7, 7.5], [9.6, 10.7], [10.15, 10.7], [11.3, 12.4],
  [12.9, 12.75], [13.7, 16.2], [16.05, 16.2], [17, 20.45], [18.5, 20.55], [19.7, 22.4],
]
const CLOSER: Keys = [
  [0, 0], [2.6, 0], [3.1, 0.5], [4, 0.5], [4.6, 0], [5.6, 0.2], [6.4, 1], [7.8, 1], [8.4, 0.2], [9, 0], [11.6, 0.1], [12, 0.6],
  [12.7, 0.6], [13.2, 0], [14, 0.7], [15.8, 0.7], [16.3, 0],
]
const HIGHER: Keys = [
  [2.6, 0], [3.1, 0.5], [4.2, 0.5], [4.8, 0], [5.7, 0.3], [6.3, 0.6], [7.9, 0.6], [8.5, 0.2], [9.7, 0.7], [11.3, 0.7], [12, 0],
  [13.4, 0], [14, 1.2], [15.7, 1.2], [16.3, 0],
]

/** Same as the `beside` variant in globals.css: the caption stands next to the scene, not under it */
const BESIDE = "(min-width: 640px) and (orientation: landscape)"

export const aimAt = (t: number): number => ease(t, AIM)

/** Where the camera looks: along the floor, how much nearer than usual and how much higher (0..1) */
export interface Shot {
  x: number
  closer: number
  higher: number
}

/** It stays clear of the caption: to the right of it, or above it */
export function frameShot(camera: THREE.PerspectiveCamera, { x, closer, higher }: Shot, gaze: Gaze, width: number, height: number): void {
  const wide = matchMedia(BESIDE).matches
  const distance = wide ? 7 : 9 / Math.max(0.62, Math.min(1.05, (width / height) * 1.25))
  camera.position.set(x + gaze.x * 0.35 + 0.25, 1.45 + higher * 1.75 - gaze.y * 0.2, distance - closer * 1.35)
  camera.lookAt(x, (wide ? 0.98 : 0.92) - closer * 0.1, 0.1)
  if (wide) camera.setViewOffset(width, height, -width * 0.17, -height * 0.02, width, height)
  else camera.setViewOffset(width, height, 0, height * 0.07, width, height)
}

/** Follows the work through the whole process */
export const aim = (camera: THREE.PerspectiveCamera, t: number, gaze: Gaze, width: number, height: number): void =>
  frameShot(camera, { x: aimAt(t), closer: ease(t, CLOSER), higher: ease(t, HIGHER) }, gaze, width, height)
