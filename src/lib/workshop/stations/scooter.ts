import type * as THREE from "three"
import { INK, PINK, SUN, WHITE } from "../ink"
import { at, ball, box, disc, group, tube } from "../shapes"
import { DEPTH, during, ease, type Frame } from "../timeline"

const WHEEL = 0.17

export function createScooter(scene: THREE.Object3D) {
  const wheels = [-0.5, 0.56].map((x) => at(group(disc(WHEEL, 0.1, INK), disc(0.075, 0.13, WHITE), box(0.03, 0.12, 0.135, INK, 0.008)), x, WHEEL, 0))
  const scooter = group(
    ...wheels,
    at(ball(0.3, PINK, [1.25, 0.78, 0.62]), -0.42, 0.42, 0),
    at(box(0.52, 0.09, 0.25, INK, 0.045), -0.27, 0.66, 0),
    at(box(0.6, 0.07, 0.32, WHITE), 0.14, 0.21, 0),
    at(box(0.09, 0.66, 0.36, PINK, 0.045), 0.45, 0.5, 0, 0, 0, 0.22),
    at(ball(0.13, PINK, [1.2, 0.8, 0.8]), 0.56, 0.3, 0),
    tube([[0.52, 0.24, 0], [0.44, 0.6, 0], [0.36, 0.96, 0]], 0.032, INK),
    tube([[0.3, 0.98, -0.24], [0.36, 0.98, 0], [0.3, 0.98, 0.24]], 0.026, INK),
    at(ball(0.075, SUN), 0.43, 0.92, 0),
    at(box(0.4, 0.035, 0.36, INK, 0.012), -0.68, 0.69, 0),
    tube([[-0.6, 0.6, 0], [-0.66, 0.64, 0], [-0.7, 0.7, 0]], 0.02, INK)
  )
  scene.add(scooter)

  return {
    update({ t, now, scooterX, driven }: Frame) {
      const running = ease(t, [[17.6, 0], [17.8, 1]])
      scooter.position.set(scooterX, Math.sin(now * 22) * 0.004 * running, DEPTH * 0.2)
      scooter.rotation.z = 0.05 * during(t, [18.55, 18.7, 18.9, 19.4])
      for (const wheel of wheels) wheel.rotation.z = -driven / WHEEL
    },
  }
}
