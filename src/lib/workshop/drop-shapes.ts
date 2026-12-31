import * as THREE from "three"
import { MOCKUP_AREA } from "@tshirt-platform/shared"

/** A drop of ink: round below, drawn to a tip that leans to one side */
export function headGeometry(): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = []
  for (let i = 0; i <= 40; i++) {
    const angle = (i / 40) * Math.PI
    const y = -Math.cos(angle)
    const up = Math.max(0, y)
    profile.push(new THREE.Vector2(Math.max(0, Math.sin(angle) * (1 - 0.34 * up ** 1.5) * 0.315), y * 0.29 + up ** 3 * 0.17))
  }
  const geometry = new THREE.LatheGeometry(profile, 40)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const k = (position.getY(i) - 0.12) / 0.34
    if (k <= 0) continue
    position.setX(i, position.getX(i) + k * k * 0.11)
    position.setZ(i, position.getZ(i) - k * k * 0.03)
  }
  geometry.computeVertexNormals()
  return geometry
}

/** Height, half width and half depth of the T-shirt it wears, hem to collar */
const BODY = [
  [-0.09, 0.262, 0.19], [-0.075, 0.27, 0.198], [0.05, 0.258, 0.188], [0.2, 0.25, 0.18], [0.34, 0.245, 0.172],
  [0.42, 0.225, 0.155], [0.475, 0.17, 0.125], [0.505, 0.105, 0.095], [0.51, 0.06, 0.06],
]

const boxy = (v: number) => Math.sign(v) * Math.abs(v) ** 0.86

export function bodyGeometry(): THREE.BufferGeometry {
  const around = 40
  const positions: number[] = []
  const index: number[] = []
  for (const [y, width, depth] of BODY) {
    for (let j = 0; j <= around; j++) {
      const angle = (j / around) * Math.PI * 2
      positions.push(width * boxy(Math.cos(angle)), y, depth * boxy(Math.sin(angle)))
    }
  }
  for (let i = 0; i < BODY.length - 1; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * (around + 1) + j
      const b = a + around + 1
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** The part of that T-shirt a design is printed on, lying just over the cloth. The drop is short: the sheet runs past the hem */
export function chestGeometry(): THREE.BufferGeometry {
  const [across, up, reach, low, high] = [18, 12, 0.86, 0, 0.41]
  const geometry = new THREE.PlaneGeometry(1, 1, across, up)
  const { position, uv } = geometry.attributes
  const at = (y: number, k: 1 | 2) => {
    const i = Math.max(1, BODY.findIndex(([h]) => h >= y))
    const [a, b] = [BODY[i - 1], BODY[i]]
    return a[k] + ((b[k] - a[k]) * (y - a[0])) / (b[0] - a[0])
  }
  const edge = boxy(Math.sin(reach))
  const sheet = (2 * edge * at(0.2, 1) * MOCKUP_AREA.heightMm) / MOCKUP_AREA.widthMm
  for (let i = 0; i < position.count; i++) {
    const y = low + uv.getY(i) * (high - low)
    const angle = (uv.getX(i) * 2 - 1) * reach
    const x = boxy(Math.sin(angle))
    position.setXYZ(i, x * at(y, 1), y, boxy(Math.cos(angle)) * at(y, 2) + 0.004)
    uv.setXY(i, (x / edge + 1) / 2, 1 - (high - y) / sheet)
  }
  return geometry
}
