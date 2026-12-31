import * as THREE from "three"
import { CYAN, INK, ink, LEAF, ORANGE, PAPER, PINK, SUN, WHITE } from "../ink"
import { at, box, cylinder, disc, group, tube } from "../shapes"

const BACK = -2.3
const PAINTS = [PINK, SUN, CYAN, ORANGE, LEAF]

function shelf(x: number, y: number, seed: number): THREE.Group {
  const things = Array.from({ length: 5 }, (_, i) => {
    const color = PAINTS[(i + seed) % PAINTS.length]
    const left = -0.62 + i * 0.31
    if ((i + seed) % 3 === 0) return at(box(0.26, 0.2, 0.24, color, 0.012), left, 0.13, 0)
    return group(at(cylinder(0.085, 0.24, color), left, 0.15, 0), at(cylinder(0.05, 0.05, INK), left, 0.29, 0))
  })
  return at(group(box(1.7, 0.06, 0.34, INK, 0.015), ...things), x, y, BACK + 0.24)
}

function lamp(x: number): THREE.Group {
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.26, 28, 1, true), ink(PINK, { side: THREE.DoubleSide }))
  const made = at(group(shade, at(cylinder(0.075, 0.05, SUN), 0, -0.11, 0), tube([[0, 0.12, 0], [0, 0.9, 0], [0, 2.4, 0]], 0.012, INK, false)), x, 2.45, -0.7)
  // The sun would throw it on the wall, far from the lamp and often without it in the picture
  made.traverse((part) => (part.castShadow = false))
  return made
}

function clock(x: number, y: number) {
  const hands = [0.13, 0.19].map((length, i) => {
    const hand = at(box(0.024 - i * 0.008, length, 0.02, INK, 0.004), 0, length / 2, 0)
    return at(group(hand), 0, 0, 0.05 + i * 0.012)
  })
  const face = at(group(disc(0.3, 0.05, INK), at(disc(0.26, 0.05, WHITE), 0, 0, 0.012, Math.PI / 2), ...hands), x, y, BACK + 0.07)
  return { face, hands }
}

/** Walls, shelves and lamps around the machines */
export function createRoom(shop: THREE.Object3D) {
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), ink(PAPER, { low: 0.02, high: 0.3 }))
  at(wall, 9, 4.5, BACK)
  wall.receiveShadow = true
  const rail = at(box(60, 0.16, 0.05, INK, 0.01), 9, 0.08, BACK + 0.03)
  const time = clock(9.6, 2.15)
  const window = (x: number) =>
    at(group(box(1.5, 1.1, 0.08, INK), at(box(1.36, 0.96, 0.08, CYAN, 0.01), 0, 0, 0.012), at(box(0.05, 0.98, 0.1, INK, 0.01), 0, 0, 0.012), at(box(1.38, 0.05, 0.1, INK, 0.01), 0, 0, 0.012)), x, 2.05, BACK + 0.04)
  const crates = [[14.1, 0.2, 0.4, PINK], [14.55, 0.2, 0.4, SUN], [14.3, 0.58, 0.36, WHITE], [18.2, 0.2, 0.4, PINK], [18.25, 0.6, 0.38, PINK]] as const
  shop.add(
    wall, rail, time.face,
    shelf(3.2, 1.85, 0), shelf(5.6, 2.2, 2), shelf(11.6, 2.1, 1), shelf(15.6, 1.8, 3), shelf(17.6, 2.25, 4),
    window(-1.9), window(7.6), window(13.6),
    ...[1.9, 5.6, 9.4, 14.2].map(lamp),
    ...crates.map(([x, y, size, color]) => at(box(size, size, size, color, 0.015), x, y, BACK + 0.45, 0, x))
  )
  return {
    update() {
      const now = new Date()
      const minutes = now.getMinutes() + now.getSeconds() / 60
      time.hands[0].rotation.z = -((now.getHours() % 12) + minutes / 60) * (Math.PI / 6)
      time.hands[1].rotation.z = -minutes * (Math.PI / 30)
    },
  }
}
