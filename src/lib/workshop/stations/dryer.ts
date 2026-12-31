import type * as THREE from "three"
import { INK, PINK, SUN } from "../ink"
import { at, ball, box, group } from "../shapes"
import { DEPTH, during, TOP, type Frame } from "../timeline"

export const BELT = { from: 10.35, to: 12.75 }

/** A belt through a hot tunnel */
export function createDryer(scene: THREE.Object3D) {
  const legs = [-1.35, -0.45, 0.45, 1.35].map((x) => at(box(0.09, TOP - 0.12, 0.6, INK, 0.02), x, (TOP - 0.12) / 2, DEPTH))
  const belt = group(at(box(3.1, 0.1, 0.82, INK, 0.05), 0, TOP - 0.08, DEPTH), ...legs)
  const lamps = Array.from({ length: 5 }, (_, i) => at(ball(0.055, PINK, [0.7, 1.5, 0.7]), -0.42 + i * 0.21, TOP + 0.24, DEPTH + 0.47))
  const tunnel = group(
    at(box(1.24, 0.4, 0.96, SUN, 0.07), 0, TOP + 0.24, DEPTH),
    at(box(1.26, 0.05, 0.7, INK, 0.02), 0, TOP + 0.02, DEPTH),
    at(box(0.3, 0.16, 0.3, INK), 0, TOP + 0.5, DEPTH),
    ...lamps
  )
  belt.position.x = tunnel.position.x = (BELT.from + BELT.to) / 2
  scene.add(belt, tunnel)

  return {
    update({ t, now }: Frame) {
      const hot = during(t, [10, 10.3, 11.1, 11.4])
      lamps.forEach((lamp, i) => lamp.scale.setScalar(0.75 + 0.4 * Math.max(0, Math.sin(now * 5 - i * 0.9)) * hot))
    },
  }
}
