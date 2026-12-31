import type * as THREE from "three"
import { INK, ink, PINK, SUN, WHITE } from "../ink"
import { at, box, cylinder, group, vec } from "../shapes"
import { DEPTH, ease, STATION, TOP, type Frame } from "../timeline"

export const BOX = { width: 0.5, height: 0.24, depth: 0.42 }
/** The box stands to the right of where the shirt is folded */
export const FOLD_X = STATION[4] - 0.42
export const BOX_X = STATION[4] + 0.3

/** The table, and the box that travels on from it to the scooter */
export function createPacking(scene: THREE.Object3D) {
  const { width, height, depth } = BOX
  const legs = [-0.74, 0.74].flatMap((x) => [-0.3, 0.3].map((z) => at(box(0.07, TOP - 0.08, 0.07, INK, 0.01), x, (TOP - 0.08) / 2, DEPTH + z)))
  const table = group(at(box(1.7, 0.07, 0.86, WHITE, 0.02), 0, TOP - 0.045, DEPTH), ...legs)
  table.position.x = STATION[4]

  const card = ink(PINK)
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number) => at(box(w, h, d, card, 0.008), x, y, z)
  const flaps = [1, -1].map((k) => {
    const lid = at(box(width, 0.018, depth / 2, card, 0.006), 0, 0, (-k * depth) / 4)
    return at(group(lid), 0, height, (k * depth) / 2)
  })
  const tape = at(box(0.09, 0.012, depth + 0.02, SUN, 0.004), 0, height + 0.016, 0)
  const seal = at(cylinder(0.075, 0.014, WHITE), 0.13, height + 0.02, 0.09)
  const parcel = group(
    wall(width, 0.02, depth, 0, 0.01, 0),
    wall(0.02, height, depth, -width / 2, height / 2, 0),
    wall(0.02, height, depth, width / 2, height / 2, 0),
    wall(width, height, 0.02, 0, height / 2, depth / 2),
    wall(width, height, 0.02, 0, height / 2, -depth / 2),
    ...flaps,
    tape,
    seal
  )
  scene.add(table, parcel)

  return {
    update({ t, x, z, yaw, bob, scooterX }: Frame) {
      const lifted = ease(t, [[15.95, 0], [16.15, 1]])
      const loaded = ease(t, [[17.02, 0], [17.32, 1]])
      const carried = vec(x + Math.sin(yaw) * 0.42, 0.56 + bob, z + Math.cos(yaw) * 0.42)
      parcel.visible = t > 12
      parcel.position.set(BOX_X, TOP, DEPTH).lerp(carried, lifted).lerp(vec(scooterX - 0.68, 0.715, DEPTH * 0.2), loaded)
      parcel.position.y += Math.sin(loaded * Math.PI) * 0.2
      parcel.rotation.y = yaw * lifted * (1 - loaded)

      const closed = ease(t, [[15.12, 0], [15.45, 1]])
      flaps[0].rotation.x = 2.2 * (1 - closed)
      flaps[1].rotation.x = -2.2 * (1 - closed)
      const taped = ease(t, [[15.5, 0], [15.66, 1]])
      tape.visible = taped > 0.02
      tape.scale.z = Math.max(0.02, taped)
      const sealed = ease(t, [[15.72, 0], [15.8, 1]])
      seal.visible = sealed > 0.02
      seal.scale.set(sealed, 1, sealed)
      parcel.scale.y = 1 - 0.12 * Math.sin(sealed * Math.PI)
      parcel.updateMatrixWorld(true)
    },
    parcel,
    side: (k: number): THREE.Vector3 => parcel.localToWorld(vec(k * (width / 2 + 0.03), height * 0.45, 0)),
  }
}
