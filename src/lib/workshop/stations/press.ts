import type * as THREE from "three"
import { INK, PINK, WHITE } from "../ink"
import { at, ball, box, clamp, group, tube, vec } from "../shapes"
import { DEPTH, during, STATION, TOP, type Frame } from "../timeline"

export const PRESS_TILT = 0.5
const X = STATION[1]

/** A heat press with a tilted bed; the lid swings over from the side */
export function createPress(scene: THREE.Object3D) {
  const handle = tube([[-0.72, 0.1, -0.24], [-0.72, 0.24, -0.28], [-0.72, 0.24, 0.28], [-0.72, 0.1, 0.24]], 0.028, INK)
  const lid = group(at(box(0.98, 0.1, 0.88, WHITE, 0.045), -0.52, 0, 0), at(box(0.55, 0.08, 0.4, PINK, 0.035), -0.52, 0.08, 0), handle)
  lid.position.set(0.56, 0.07, 0)
  const bed = group(at(box(1.02, 0.09, 0.92, INK), 0, -0.075, 0), lid, at(box(0.14, 0.2, 0.5, PINK), 0.58, 0, 0))
  at(bed, X, TOP + 0.02, DEPTH, PRESS_TILT)
  const steam = Array.from({ length: 9 }, (_, i) => ball(0.09 + 0.02 * (i % 3), WHITE))
  scene.add(bed, at(box(0.96, TOP - 0.16, 0.56, PINK, 0.06), X, (TOP - 0.16) / 2, DEPTH - 0.03), ...steam)

  return {
    update({ t }: Frame) {
      lid.rotation.z = -1.75 * (1 - during(t, [3.18, 3.42, 3.86, 4.05]))
      steam.forEach((puff, i) => {
        const life = clamp((t - 3.42 - i * 0.03) / 0.55)
        const angle = (i / 9) * Math.PI * 2
        puff.visible = life > 0 && life < 1
        puff.position.set(
          X + Math.cos(angle) * (0.5 + life * 0.5),
          TOP + 0.15 + life * 0.8 + 0.1 * (i % 2),
          DEPTH + Math.sin(angle) * (0.42 + life * 0.3)
        )
        puff.scale.setScalar(Math.max(0.01, Math.sin(life * Math.PI)) * 1.25)
      })
      bed.updateMatrixWorld(true)
    },
    grip: (i: number): THREE.Vector3 => handle.localToWorld(vec(-0.72, 0.24, i ? -0.2 : 0.05)),
  }
}
