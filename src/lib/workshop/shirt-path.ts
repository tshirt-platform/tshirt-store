import * as THREE from "three"
import { clamp, vec } from "./shapes"
import { BELT } from "./stations/dryer"
import { FOLD_X } from "./stations/packing"
import { PRESS_TILT } from "./stations/press"
import { PRINTER_TILT } from "./stations/printer"
import { RAIL } from "./stations/start"
import { DEPTH, during, ease, LYING, SHIRT, STATION, TOP, walk, type Frame } from "./timeline"

const turned = (rx: number, ry: number, rz = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ"))

/** How far the shirt is folded: sleeves in, then hem up */
export const folds = (t: number) => ({
  sides: ease(t, [[14.02, 0], [14.32, 1]]),
  hem: ease(t, [[14.36, 0], [14.66, 1]]),
  boxed: ease(t, [[14.68, 0], [15.08, 1]]),
})

/** 1 in the drop's hands, 0 lying on a machine */
export const inHands = (t: number): number =>
  clamp(during(t, [1.42, 1.55, 2.62, 2.95], [4.05, 4.35, 5.42, 5.8], [8.35, 8.65, 9.66, 10.05], [11.35, 11.65, 13.72, 14]))

/** Held up to look at the finished print */
export const inspecting = (t: number): number => during(t, [11.75, 12, 12.65, 12.85])

/** The machine under the shirt; it changes only while the shirt is fully in hand */
function lyingX(t: number): number {
  if (t > 13) return FOLD_X
  if (t > 8.7) return walk(t, [[10.12, BELT.from], [11.32, BELT.to]])
  return t > 4.4 ? STATION[2] : STATION[1]
}

function carriedAt(frame: Frame): { position: THREE.Vector3; rotation: THREE.Quaternion } {
  const { t, now, x, z, yaw, bob, walking, steps, behind } = frame
  const up = inspecting(t)
  const high = Math.min(1, during(t, [1.9, 2.2, 3, 3.01], [4, 4.01, 4.7, 4.95], [4.95, 5.3, 5.95, 5.96], [8.2, 8.21, 9, 9.2], [9.2, 9.55, 10.2, 10.21], [11.3, 11.31, 11.62, 11.85], [12.95, 13.4, 14.2, 14.21]))
  const overMachine = during(t, [5, 5.2, 5.52, 5.75], [8.35, 8.55, 8.85, 9])
  const height = 0.7 + bob + up * 0.2 + high * (0.36 + 0.2 * behind) + 0.19 * overMachine + Math.sin(now * 2.4) * 0.006
  const ahead = 0.34 + up * 0.08 + high * 0.1
  const aside = up * 0.52 - 0.42 * during(t, [13.1, 13.55, 14.2, 14.21])
  const sway = walking * Math.sin(steps * Math.PI * 4)
  return {
    position: vec(x + Math.sin(yaw) * ahead + aside, height, z + Math.cos(yaw) * ahead),
    rotation: turned(0.1 - high * (1.12 - 0.12 * behind) - 0.12 * sway - up * 0.1, yaw, Math.sin(steps * Math.PI * 2) * 0.05 * walking),
  }
}

/** Puts the shirt where it is at this moment: off the rack, in hand, on a machine, folded, boxed */
export function moveShirt(shirt: THREE.Object3D, frame: Frame): void {
  const { t } = frame
  const held = inHands(t)
  const carried = carriedAt(frame)
  shirt.visible = t > 1.38 && t < 15.12

  if (t < 1.55) {
    const taken = ease(t, [[1.38, 0], [1.55, 1]])
    shirt.position.set(RAIL.x(0), RAIL.y, RAIL.z).lerp(carried.position, taken)
    shirt.quaternion.slerpQuaternions(turned(0, RAIL.turn), carried.rotation, taken)
    shirt.scale.setScalar(RAIL.scale + (SHIRT - RAIL.scale) * taken)
    return
  }
  const tilt = ease(t, [[4.36, PRESS_TILT], [4.46, PRINTER_TILT], [8.66, PRINTER_TILT], [8.76, 0]])
  const rest = TOP + ease(t, [[4.36, 0.05], [4.46, 0.09], [8.66, 0.09], [8.76, 0.035]])
  shirt.position.set(lyingX(t), rest, DEPTH).lerp(carried.position, held)
  shirt.position.y += 0.1 * Math.sin(held * Math.PI)
  shirt.quaternion.slerpQuaternions(turned(tilt - Math.PI / 2, 0), carried.rotation, held)
  shirt.scale.set(SHIRT, SHIRT, SHIRT * (LYING + (1 - LYING) * held))
  if (t <= 14) return

  const { sides, hem, boxed } = folds(t)
  const arc = Math.sin(boxed * Math.PI)
  shirt.scale.set(SHIRT * (1 - 0.52 * sides), SHIRT * (1 - 0.56 * hem), SHIRT * (LYING + 0.18 * sides + 0.22 * hem))
  shirt.position.set(FOLD_X + 0.72 * boxed, TOP + 0.04 + hem * 0.03 + arc * 0.2, DEPTH - 0.02 + arc * 0.12)
}
