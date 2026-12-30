import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { ink, outline } from "./ink"

type Paint = string | THREE.Material
export type Point = [x: number, y: number, z: number]

const plain = new Map<string, THREE.Material>()
function paint(color: Paint): THREE.Material {
  if (typeof color !== "string") return color
  const known = plain.get(color) ?? ink(color)
  plain.set(color, known)
  return known
}

export const vec = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z)
export const clamp = (v: number, min = 0, max = 1): number => Math.max(min, Math.min(max, v))

/** `outlined: false` is for small marks that sit on something already outlined */
export function mesh(geometry: THREE.BufferGeometry, color: Paint, outlined = true): THREE.Mesh {
  const made = new THREE.Mesh(geometry, paint(color))
  made.castShadow = made.receiveShadow = true
  made.frustumCulled = false
  if (outlined) {
    const line = new THREE.Mesh(geometry, outline)
    line.frustumCulled = false
    made.add(line)
  }
  return made
}

export function at<T extends THREE.Object3D>(object: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  object.position.set(x, y, z)
  object.rotation.set(rx, ry, rz)
  return object
}

export function group(...parts: THREE.Object3D[]): THREE.Group {
  const made = new THREE.Group()
  if (parts.length > 0) made.add(...parts)
  return made
}

export const box = (w: number, h: number, d: number, color: Paint, radius = 0.03): THREE.Mesh =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)), color)

export function cylinder(radius: number, height: number, color: Paint): THREE.Mesh {
  const e = Math.min(0.012, radius * 0.3, height * 0.3)
  const half = height / 2
  const profile = [[0, -half], [radius - e, -half], [radius, e - half], [radius, half - e], [radius - e, half], [0, half]]
  return mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), 28), color)
}

/** A cylinder facing the viewer, like a wheel */
export const disc = (radius: number, depth: number, color: Paint): THREE.Mesh => at(cylinder(radius, depth, color), 0, 0, 0, Math.PI / 2)

export function ball(radius: number, color: Paint, scale: Point = [1, 1, 1], outlined = true): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(radius, 24, 18)
  geometry.scale(...scale)
  return mesh(geometry, color, outlined)
}

export function tube(points: Point[], radius: number, color: Paint, outlined = true): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => vec(...p)))
  return mesh(new THREE.TubeGeometry(curve, 40, radius, 12), color, outlined)
}
