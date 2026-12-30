import type * as THREE from "three"
import { Drop, type Foot, type Pose } from "./drop"
import { clamp, vec } from "./shapes"
import { folds, inHands, inspecting } from "./shirt-path"
import { BOX, BOX_X, FOLD_X } from "./stations/packing"
import { DEPTH, during, ease, TOP, type Frame } from "./timeline"

const TAU = Math.PI * 2
const STRIDE = 0.49

/** What the hands take hold of; the stations and the shirt know where it is */
export interface Grips {
  shirt: THREE.Object3D
  pressHandle: (hand: number) => THREE.Vector3
  printButton: () => THREE.Vector3
  boxSide: (side: number) => THREE.Vector3
}

/** Where the visitor's mouse is, -1..1 each way */
export interface Gaze {
  x: number
  y: number
}

type Body = Omit<Pose, "feet" | "hands">

function bodyAt(f: Frame, gaze: Gaze): Body {
  const { t, now, walking, steps, riding, driven, printing, glad } = f
  const up = inspecting(t)
  const swing = Math.sin(steps * TAU)
  const lean =
    0.24 * during(t, [2.65, 2.9, 3, 3.15], [5.45, 5.7, 5.75, 5.95], [13.75, 13.95, 14.7, 15]) +
    0.3 * during(t, [3.18, 3.4, 3.86, 4]) +
    0.22 * during(t, [4.05, 4.2, 4.25, 4.4]) +
    0.2 * during(t, [6.3, 6.6, 7.7, 7.95]) +
    0.25 * during(t, [15.45, 15.55, 15.8, 15.95])
  const lookDown = during(t, [2.7, 2.9, 4.1, 4.3], [5.5, 5.7, 5.9, 6.1], [6.1, 6.3, 7.95, 8.1], [13.8, 14, 15.9, 16.1])
  return {
    now,
    x: f.x + driven + 0.32 * riding,
    y: Math.sin((glad * Math.PI) / 2) * 0.2,
    z: f.z + 0.46 * Math.sin(riding * Math.PI),
    yaw: f.yaw,
    bob: riding > 0 ? 0.19 * riding + Math.sin(riding * Math.PI) * 0.18 : f.bob,
    squash: 0.07 * during(t, [3.3, 3.45, 3.8, 3.95]) - 0.05 * glad,
    lean: 0.07 * walking + lean - 0.1 * up + 0.12 * riding + 0.1 * driven ** 0.3,
    roll: 0.05 * swing * walking + Math.sin(t * 26 - 1) * 0.05 * printing,
    twist: 0.16 * swing * walking,
    look: {
      yaw:
        gaze.x * 0.5 * (1 - walking) +
        Math.sin(t * 26 - 0.5) * 0.35 * printing -
        0.25 * during(t, [0.05, 0.1, 0.9, 1]) -
        0.84 * during(t, [17.7, 17.9, 18.4, 18.6]) +
        0.22 * up,
      pitch: gaze.y * 0.25 + 0.13 * lookDown,
      roll: 0.16 * up,
    },
    mouth: Math.max(printing * 0.8, glad, during(t, [0.5, 0.58, 0.75, 0.85]), during(t, [18, 18.1, 18.4, 18.5])),
    squint: glad > 0.5 || during(t, [12.15, 12.2, 12.35, 12.4]) > 0.5,
  }
}

/** Each foot stays planted while the body passes over it, then swings forward */
function feetAt(f: Frame, body: Body): Foot[] {
  const { walking, steps, riding } = f
  return Drop.standingFeet(body, 0.105).map((foot, i) => {
    const phase = (((steps + i * 0.5) % 1) + 1) % 1
    const planted = phase < 0.5
    const swing = 2 * (phase - 0.5)
    const ahead = (planted ? 0.5 - 2 * phase : swing - 0.5) * STRIDE
    const pitch = planted ? Math.max(0, phase - 0.4) * 4 : 0.5 * (1 - swing) - 0.35 * swing
    const moved: Foot = {
      x: foot.x + ahead * walking,
      y: body.y + (planted ? 0 : Math.sin(swing * Math.PI)) * 0.13 * walking,
      z: foot.z,
      pitch: pitch * walking,
      yaw: foot.yaw * (1 - walking) + 1.45 * walking,
    }
    if (riding === 0) return moved
    const over = i === 0 ? 0.25 * Math.sin(riding * Math.PI) : 0
    return {
      x: moved.x + (body.x + 0.36 - moved.x) * riding,
      y: moved.y + (0.245 - moved.y) * riding + over,
      z: moved.z + (body.z + (i === 0 ? -0.09 : 0.09) - moved.z) * riding,
      pitch: moved.pitch,
      yaw: 1.57,
    }
  })
}

function handsAt(f: Frame, body: Body, grips: Grips): THREE.Vector3[] {
  const { t, now, walking, steps, riding, scooterX, printing, glad } = f
  const swing = Math.sin(steps * TAU) * 0.3 * walking
  const hands = [0, 1].map((i) => Drop.restingHand(i, body, 0.06 * walking, i === 0 ? -swing : swing))
  const move = (i: number, to: THREE.Vector3, share: number) => {
    if (share > 0) hands[i].lerp(to, clamp(share))
  }
  const both = (to: (i: number, side: number) => THREE.Vector3, share: number) => {
    if (share > 0) [0, 1].forEach((i) => move(i, to(i, i === 0 ? 1 : -1), share))
  }

  const holding =
    inHands(t) * (t > 1.5 ? 1 : ease(t, [[1.38, 0], [1.5, 1]])) +
    during(t, [2.9, 2.95, 2.95, 3.12], [4, 4.12, 4.2, 4.4], [5.75, 5.8, 5.8, 5.88], [8.28, 8.36, 8.4, 8.7], [10, 10.05, 10.05, 10.3], [11.2, 11.34, 11.4, 11.7])
  both((_, k) => grips.shirt.localToWorld(vec(k * 0.235, 0.285, 0)).add(vec(0, 0.01, 0)), holding)
  // The file: follow the scan, stamp it, reach for a blank shirt
  move(1, vec(-0.05, 1.22 + 0.12 * Math.sin(t * 9), 0.02), during(t, [0.02, 0.12, 0.5, 0.56]))
  move(1, vec(-0.03, 0.86, -0.02), during(t, [0.54, 0.6, 0.8, 0.95]))
  move(1, vec(1.37, 1.36, -0.62), during(t, [1.2, 1.32, 1.38, 1.48]))
  both((i) => grips.pressHandle(i), during(t, [3.1, 3.2, 3.98, 4.08]))
  move(0, grips.printButton(), during(t, [5.8, 5.9, 5.98, 6.12]))
  both((_, k) => vec(body.x + k * 0.36, 1.62, 0.05), glad)
  if (printing > 0 || t > 6) both((_, k) => vec(body.x + k * 0.3, 1.13, DEPTH - 0.42), during(t, [6.15, 6.35, 7.9, 8.05]))
  // Fold the sleeves in, the hem up, into the box, close it, seal it, carry it
  const { sides, hem } = folds(t)
  both((_, k) => vec(FOLD_X + k * (0.42 - 0.36 * sides), TOP + 0.08, DEPTH + 0.05), during(t, [13.98, 14.03, 14.3, 14.38]))
  both((_, k) => vec(FOLD_X + k * 0.16, TOP + 0.09, DEPTH + 0.32 - 0.34 * hem), during(t, [14.32, 14.38, 14.6, 14.66]))
  both((_, k) => grips.shirt.position.clone().add(vec(k * 0.2, 0.02, 0)), during(t, [14.62, 14.7, 15, 15.1]))
  both((i, k) => vec(BOX_X + k * 0.18, TOP + BOX.height + 0.06, DEPTH + (i === 0 ? 0.14 : -0.12)), during(t, [15.12, 15.25, 15.45, 15.6]))
  const strike = 0.3 * during(t, [15.6, 15.66, 15.68, 15.76])
  both((i) => vec(BOX_X + (i === 0 ? 0.13 : 0), TOP + BOX.height + 0.05 + strike, DEPTH + 0.08), during(t, [15.55, 15.64, 15.82, 15.92]))
  both((_, k) => grips.boxSide(k), during(t, [15.88, 15.97, 17.28, 17.4]))
  if (riding > 0) {
    both((_, k) => vec(scooterX + 0.3, 0.99, body.z - k * 0.22), ease(t, [[17.5, 0], [17.75, 1]]))
    move(1, vec(body.x + 0.5, 1.5 + 0.05 * Math.sin(now * 9), body.z + 0.34), during(t, [17.95, 18.1, 18.4, 18.5]))
  }
  return hands
}

export function act(frame: Frame, gaze: Gaze, grips: Grips): Pose {
  const body = bodyAt(frame, gaze)
  return { ...body, feet: feetAt(frame, body), hands: handsAt(frame, body, grips) }
}
