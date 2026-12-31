import * as THREE from "three"
import type { Gaze } from "../acting"
import { Drop, type Pose } from "../drop"
import { CYAN, INK, LEAF, ORANGE, PINK, SUN, WHITE } from "../ink"
import { at, ball, box, cylinder, group, vec } from "../shapes"
import { createHelmet } from "../stage"
import { BOX } from "../stations/packing"
import { during, ease } from "../timeline"
import { house } from "./street"

type Stand = { x: number; z: number; yaw: number; now: number } & Partial<Pick<Pose, "y" | "bob" | "squash" | "lean" | "mouth" | "squint" | "look">>

/** A drop on its feet, hands at its sides until told otherwise */
function standing(p: Stand): Pose {
  const body = { y: 0, bob: 0, squash: 0, lean: 0, roll: 0, twist: 0, mouth: 0, squint: false, look: { yaw: 0, pitch: 0, roll: 0 }, ...p }
  return { ...body, feet: Drop.standingFeet(body, 0.105), hands: [0, 1].map((i) => Drop.restingHand(i, body, 0, 0)) }
}

/** At the customer's door: the order is worn at once */
export function createHome(home: THREE.Object3D) {
  const print = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })
  let customer = new Drop(home, { skin: CYAN, shirt: WHITE, shoes: ORANGE })
  const courier = new Drop(home, { skin: PINK, shirt: WHITE, shoes: SUN })
  courier.head.add(createHelmet(SUN))

  const { width, height, depth } = BOX
  const flap = (k: number) => at(box(width, 0.016, depth / 2, PINK, 0.005), 0, height + 0.05, k * (depth / 2 + 0.06), k * 0.75)
  const inside = at(box(width - 0.05, 0.02, depth - 0.05, INK, 0.004), 0, height - 0.01, 0)
  const parcel = at(group(at(box(width, height, depth, PINK, 0.012), 0, height / 2, 0), inside, flap(1), flap(-1)), -0.12, 0, 0.75, 0, 0.35)
  const pot = (x: number) => at(group(at(cylinder(0.15, 0.26, ORANGE), 0, 0.13, 0), at(ball(0.24, LEAF, [1, 1.25, 1]), 0, 0.46, 0)), x, 0, -1.05)
  const paper = [PINK, SUN, CYAN, ORANGE, WHITE, LEAF]
  const confetti = Array.from({ length: 26 }, (_, i) => box(0.07, 0.045, 0.012, paper[i % paper.length], 0.004))
  home.add(at(house(SUN, PINK, 3.1), 0.9, 0, -2), at(house(WHITE, INK, 2.5), -2.7, 0, -2.3), at(house(ORANGE, LEAF, 2.8), 4.4, 0, -2.4), at(box(1.3, 0.09, 0.8, WHITE, 0.02), 0.22, 0.03, -1.1), pot(-0.72), pot(1.22), parcel, ...confetti)

  return {
    /** `art` is what shows on the chest; null when there is nothing on the front */
    wear(hex: string, art: HTMLCanvasElement | null) {
      if (art) {
        print.map?.dispose()
        print.map = new THREE.CanvasTexture(art)
        print.map.colorSpace = THREE.SRGBColorSpace
        print.needsUpdate = true
      }
      customer.remove()
      customer = new Drop(home, { skin: CYAN, shirt: hex, shoes: ORANGE, ...(art ? { print } : {}) })
    },
    update(seconds: number, gaze: Gaze) {
      const beat = seconds % 6
      const joy = during(beat, [0.2, 0.5, 2.3, 2.7])
      const hop = joy * Math.abs(Math.sin(beat * 6))
      const admire = during(beat, [3.1, 3.5, 5, 5.5])
      const you = standing({
        x: 0.62, z: 0.35, yaw: -0.12, now: seconds, y: hop * 0.17, squash: joy * 0.07 * (1 - hop), mouth: joy, squint: joy > 0.6,
        look: { yaw: gaze.x * 0.4 * (1 - admire), pitch: gaze.y * 0.2 + 0.42 * admire, roll: 0.12 * admire },
      })
      const lift = (to: (k: number) => THREE.Vector3, share: number) => you.hands.forEach((h, i) => h.lerp(to(i === 0 ? 1 : -1), share))
      lift((k) => vec(you.x + k * 0.38, 1.5 + you.y, 0.45), joy)
      // Holds the hem out to read the print
      lift((k) => vec(you.x + k * 0.27, 0.47, 0.6), admire)
      customer.pose(you)

      const wave = during(beat, [0.6, 1, 4.4, 4.9])
      const them = standing({ x: -0.95, z: 0.3, yaw: 0.5, now: seconds + 2, mouth: 0.8 * wave, look: { yaw: 0.25 - 0.3 * wave, pitch: 0, roll: 0.08 * wave } })
      them.hands[1].lerp(vec(-1.38, 1.36 + 0.07 * Math.sin(seconds * 9), 0.42), wave)
      courier.pose(them)

      confetti.forEach((bit, i) => {
        const life = ease(beat, [[0.35, 0], [3.4, 1]])
        const angle = i * 2.4
        const far = 0.35 + (i % 7) * 0.16
        const up = Math.max(0.02, 0.9 + 4.4 * life * (1 + (i % 5) * 0.08) - 6.2 * life * life)
        bit.visible = beat > 0.35 && life < 1
        bit.position.set(0.2 + Math.cos(angle) * far * (0.4 + life * 1.5), up, 0.4 + Math.sin(angle) * far * (0.3 + life * 0.7))
        bit.rotation.set(seconds * 5 + i, i, seconds * 3 + i)
      })
    },
  }
}
