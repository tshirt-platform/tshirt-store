import type * as THREE from "three"
import { CYAN, INK, LEAF, PINK, SUN, WHITE } from "../ink"
import { at, box, clamp, cylinder, group, vec } from "../shapes"
import { DEPTH, during, ease, STATION, TOP, type Frame } from "../timeline"

export const PRINTER_TILT = 0.8
const X = STATION[2]
/** The print area on the bed runs from the hem side to the collar side; the ink edge stays under the bar */
const HEM = 0.3
const COLLAR = -0.25

/** A garment printer drawn as an easel, so the print stays in view: the bar climbs, the head runs across */
export function createPrinter(scene: THREE.Object3D) {
  const button = cylinder(0.05, 0.04, PINK)
  const inks = [SUN, CYAN, WHITE].map((c, i) => at(cylinder(0.026, 0.09, c), -0.065 + i * 0.065, 0.14, 0))
  const head = group(box(0.23, 0.2, 0.24, PINK, 0.035), at(box(0.15, 0.05, 0.12, INK, 0.01), 0, -0.11, 0), ...inks)
  const ends = [-0.62, 0.62].map((x) => at(box(0.12, 0.16, 0.14, LEAF), x, 0.09, 0))
  const bar = group(at(box(1.42, 0.1, 0.15, LEAF, 0.045), 0, 0.15, 0), ...ends, button, head)
  const rails = [-0.6, 0.6].map((x) => at(box(0.1, 0.12, 1.3, LEAF), x, 0, -0.1))
  const bed = group(at(box(1.3, 0.09, 1, INK, 0.04), 0, -0.1, 0), at(box(0.8, 0.05, 0.92, SUN, 0.02), 0, -0.045, 0), ...rails, bar)
  at(bed, X, TOP + 0.06, DEPTH, PRINTER_TILT)
  scene.add(bed, at(box(1.15, TOP - 0.12, 0.5, INK, 0.06), X, (TOP - 0.12) / 2, DEPTH - 0.02))

  const barAt = (t: number) => ease(t, [[5.95, 0.62], [6.12, HEM], [7.95, COLLAR], [8, -0.27], [8.28, 0.62]])
  return {
    update({ t, printing }: Frame) {
      bar.position.z = clamp(barAt(t), -0.66, 0.44)
      head.position.set(Math.sin(t * 26) * 0.4 * printing, 0.15, 0.11)
      button.position.set(0.6, 0.215 - 0.02 * during(t, [5.85, 5.92, 5.98, 6.08]), 0)
      bed.updateMatrixWorld(true)
    },
    /** Share of the print already on the cloth */
    printed: (t: number): number => (t > 7.95 ? 1 : clamp((HEM - barAt(t)) / (HEM - COLLAR))),
    button: (): THREE.Vector3 => button.getWorldPosition(vec()).add(vec(0, 0.05, 0)),
  }
}
