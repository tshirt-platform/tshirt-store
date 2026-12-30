import * as THREE from "three"
import { mesh, vec } from "./shapes"

const AROUND = 14

/** An arm, sleeve or leg: a tube bent through a joint, rebuilt every frame */
export class Limb {
  readonly mesh: THREE.Mesh
  private readonly positions: THREE.BufferAttribute
  private readonly normals: THREE.BufferAttribute

  constructor(color: string | THREE.Material, private readonly radius: (along: number) => number, private readonly rings = 16) {
    const row = AROUND + 1
    const count = (rings + 1) * row
    this.positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
    this.normals = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
    const index: number[] = []
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < AROUND; j++) {
        const a = i * row + j
        const b = a + row
        index.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", this.positions)
    geometry.setAttribute("normal", this.normals)
    geometry.setIndex(index)
    this.mesh = mesh(geometry, color)
  }

  /** From `start` to `end` through `joint`. A sleeve covers only the first part, up to `until` */
  bend(start: THREE.Vector3, joint: THREE.Vector3, end: THREE.Vector3, until = 1): void {
    const control = joint.clone().multiplyScalar(2).addScaledVector(start, -0.5).addScaledVector(end, -0.5)
    const [center, along, u, v] = [vec(), vec(), vec(), vec()]
    const reference = vec(0.13, 0.2, 1).normalize()
    let n = 0
    for (let i = 0; i <= this.rings; i++) {
      const t = (until * i) / this.rings
      const s = 1 - t
      center.set(0, 0, 0).addScaledVector(start, s * s).addScaledVector(control, 2 * s * t).addScaledVector(end, t * t)
      along.set(0, 0, 0).addScaledVector(start, -2 * s).addScaledVector(control, 2 * (s - t)).addScaledVector(end, 2 * t).normalize()
      u.crossVectors(reference, along).normalize()
      v.crossVectors(along, u)
      const r = this.radius(i / this.rings)
      for (let j = 0; j <= AROUND; j++) {
        const angle = (j / AROUND) * Math.PI * 2
        const [c, d] = [Math.cos(angle), Math.sin(angle)]
        const [x, y, z] = [u.x * c + v.x * d, u.y * c + v.y * d, u.z * c + v.z * d]
        this.positions.setXYZ(n, center.x + x * r, center.y + y * r, center.z + z * r)
        this.normals.setXYZ(n++, x, y, z)
      }
    }
    this.positions.needsUpdate = this.normals.needsUpdate = true
  }
}
