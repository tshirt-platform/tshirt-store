import * as THREE from "three"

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

export function bodyGeometry(): THREE.BufferGeometry {
  const around = 40
  const positions: number[] = []
  const index: number[] = []
  const boxy = (v: number) => Math.sign(v) * Math.abs(v) ** 0.86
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
