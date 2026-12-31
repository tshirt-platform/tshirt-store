import * as THREE from "three"
import { act, type Gaze } from "../acting"
import { Drop } from "../drop"
import { CYAN, INK, LEAF, ORANGE, PINK, SUN, WHITE } from "../ink"
import { at, ball, box, cylinder, group } from "../shapes"
import { createHelmet } from "../stage"
import { BOX } from "../stations/packing"
import { createScooter } from "../stations/scooter"
import { DEPTH, during, frameAt } from "../timeline"

/** The street repeats after this many metres, so the ride never ends and never jumps */
const BLOCK = 13.2
const SPEED = 3.1
const FRONT = -2.4

export function house(color: string, roof: string, height: number): THREE.Group {
  const window = (x: number, y: number) => group(at(box(0.5, 0.62, 0.06, INK, 0.012), x, y, 0.52), at(box(0.4, 0.52, 0.06, WHITE, 0.01), x, y, 0.535))
  const upper = height > 2.4 ? [window(-0.72, height - 0.62), window(0.12, height - 0.62), window(0.82, height - 0.62)] : []
  return group(
    at(box(2.5, height, 1, color, 0.03), 0, height / 2, 0),
    at(box(2.7, 0.16, 1.2, roof, 0.03), 0, height + 0.06, 0),
    at(box(0.72, 1.34, 0.08, INK, 0.015), -0.68, 0.68, 0.5),
    at(box(0.58, 1.24, 0.08, roof, 0.012), -0.68, 0.64, 0.52),
    at(ball(0.035, SUN), -0.48, 0.66, 0.58),
    window(0.62, 1),
    ...upper
  )
}

function block(): THREE.Group {
  const tree = (x: number) => at(group(at(cylinder(0.05, 0.9, INK), 0, 0.45, 0), at(ball(0.42, LEAF, [1, 1.1, 1]), 0, 1.2, 0), at(ball(0.28, LEAF), 0.26, 0.98, 0.14)), x, 0, FRONT + 1.15)
  const dashes = Array.from({ length: 6 }, (_, i) => at(box(1, 0.012, 0.09, WHITE, 0.004), i * 2.2, 0.004, 0.95))
  return group(
    at(house(PINK, INK, 2.9), 0, 0, FRONT), at(house(SUN, PINK, 2.1), 3.3, 0, FRONT),
    at(house(WHITE, LEAF, 3.1), 6.6, 0, FRONT), at(house(ORANGE, INK, 2.3), 9.9, 0, FRONT),
    at(box(BLOCK, 0.08, 0.95, WHITE, 0.01), BLOCK / 2 - 1.65, 0.03, FRONT + 1.05),
    tree(1.65), tree(8.2), ...dashes
  )
}

/** The parcel on its way */
export function createStreet(street: THREE.Object3D) {
  const blocks = [-1, 0, 1, 2].map(block)
  const courier = new Drop(street, { skin: PINK, shirt: WHITE, shoes: SUN })
  courier.head.add(createHelmet(SUN))
  const scooter = createScooter(street)
  const parcel = group(box(BOX.width, BOX.height, BOX.depth, PINK, 0.012), at(box(0.09, 0.012, BOX.depth + 0.02, CYAN, 0.004), 0, BOX.height / 2 + 0.005, 0))
  const puffs = Array.from({ length: 5 }, () => ball(0.07, WHITE))
  street.add(...blocks, parcel, ...puffs)
  const nowhere = () => new THREE.Vector3()
  const grips = { shirt: parcel, pressHandle: nowhere, printButton: nowhere, boxSide: nowhere }

  return {
    /** Returns where along the street the scooter is */
    update(seconds: number, gaze: Gaze): number {
      // Every few seconds the courier looks over and waves
      const wave = during(seconds % 7, [1, 1.5, 3.4, 3.9])
      const still = frameAt(17.88 + 0.32 * wave, seconds)
      const driven = (seconds * SPEED) % BLOCK
      const bump = Math.max(0, Math.sin(seconds * 5.2)) ** 6 * 0.035
      const frame = { ...still, driven, scooterX: still.scooterX + driven }
      const x = frame.scooterX
      scooter.update(frame)
      const pose = act(frame, gaze, grips)
      courier.pose({ ...pose, lean: 0.2, bob: pose.bob + bump })
      at(parcel, x - 0.68, 0.715 + BOX.height / 2 + bump, DEPTH * 0.2, 0, 0, bump)
      blocks.forEach((b, i) => (b.position.x = 20 + (i - 1) * BLOCK))
      puffs.forEach((puff, i) => {
        const life = (seconds * 1.7 + i / puffs.length) % 1
        puff.position.set(x - 0.85 - life * 1.1, 0.24 + life * 0.3, DEPTH * 0.2)
        puff.scale.setScalar(Math.max(0.01, Math.sin(life * Math.PI)) * 0.9)
      })
      return x
    },
  }
}
