import * as THREE from "three"
import { MOCKUP_AREA } from "@tshirt-platform/shared"
import { loadShirtMesh, STRIDE } from "@/lib/shirt3d/mesh"
import { ink } from "./ink"
import { mesh } from "./shapes"

/** The same cloth-simulated shirt as the big one at the top of the page, in metres */
export async function loadTeeGeometry(): Promise<THREE.BufferGeometry> {
  const { vertices, triangles } = await loadShirtMesh()
  const data = new DataView(vertices)
  const count = vertices.byteLength / STRIDE
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  const pattern = new Float32Array(count * 2)
  const back = new Float32Array(count)
  const seams = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const o = i * STRIDE
    for (let k = 0; k < 3; k++) {
      position[i * 3 + k] = (data.getInt16(o + k * 2, true) / 32767) * 0.65534
      normal[i * 3 + k] = data.getInt8(o + 8 + k) / 127
      seams[i * 3 + k] = (data.getUint8(o + 16 + k) / 255) * 12.75
    }
    back[i] = data.getUint8(o + 7)
    pattern[i * 2] = (data.getInt16(o + 12, true) / 32767) * 109.2233
    pattern[i * 2 + 1] = (data.getInt16(o + 14, true) / 32767) * 109.2233
  }
  const geometry = new THREE.BufferGeometry()
  const add = (name: string, values: Float32Array, size: number) => geometry.setAttribute(name, new THREE.BufferAttribute(values, size))
  add("position", position, 3)
  add("normal", normal, 3)
  add("pattern", pattern, 2)
  add("back", back, 1)
  add("seams", seams, 3)
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(triangles), 1))
  return geometry
}

const [WIDTH, HEIGHT] = [MOCKUP_AREA.widthMm / 10, MOCKUP_AREA.heightMm / 10]
const TOP = MOCKUP_AREA.topOffsetMm.front / 10

const CODE = {
  key: "tee",
  vertexHead: `attribute vec2 pattern; attribute float back; attribute vec3 seams;
varying vec2 vPattern; varying float vBack; varying vec3 vSeams;\n`,
  vertexBody: "vPattern = pattern; vBack = back; vSeams = seams;",
  fragmentHead: `uniform sampler2D uArt; uniform float uPrinted, uUnderbase;
varying vec2 vPattern; varying float vBack; varying vec3 vSeams;\n`,
  // Printing runs from the hem side up; on dark cloth a white coat goes down just ahead of the colours
  color: `
if (gl_FrontFacing) {
  float e = max(max(length(fwidth(vPattern)), .03) * .8, .10);
  float seam = min(min(abs(vSeams.x - 2.4), abs(vSeams.y - 2.2)), vSeams.z);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.30, .16, .34), (1. - smoothstep(e * .7, e * 1.5, seam)) * .9);
  vec2 a = (vPattern - vec2(${(-WIDTH / 2).toFixed(2)}, ${TOP.toFixed(2)})) / vec2(${WIDTH.toFixed(2)}, ${HEIGHT.toFixed(2)});
  if (vBack < .5 && a.x > 0. && a.x < 1. && a.y > 0. && a.y < 1.) {
    vec4 art = texture2D(uArt, a);
    float printed = step(1. - a.y, uPrinted);
    float white = step(1. - a.y, uPrinted + .16) * step(.001, uPrinted) * uUnderbase * (1. - printed);
    if (art.a > .001) diffuseColor.rgb = mix(diffuseColor.rgb, mix(art.rgb / art.a, vec3(1.), white), art.a * max(printed, white));
  }
} else diffuseColor.rgb *= .5;`,
}

export interface Tee {
  mesh: THREE.Mesh
  setCloth(hex: string): void
  setArt(art: HTMLCanvasElement): void
  /** How far the print has come, 0..1 */
  print(share: number, underbase: boolean): void
}

export function createTee(geometry: THREE.BufferGeometry, cloth: string): Tee {
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  blank.needsUpdate = true
  const uniforms = {
    uArt: { value: blank as THREE.Texture },
    uPrinted: { value: 0 },
    uUnderbase: { value: 0 },
  }
  const material = ink(cloth, { side: THREE.DoubleSide, low: 0.14, high: 0.72, uniforms, code: CODE })
  return {
    mesh: mesh(geometry, material),
    setCloth: (hex) => void material.color.set(hex),
    setArt(art) {
      const texture = new THREE.CanvasTexture(art)
      texture.flipY = false
      texture.premultiplyAlpha = true
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 4
      uniforms.uArt.value.dispose()
      uniforms.uArt.value = texture
    },
    print(share, underbase) {
      uniforms.uPrinted.value = share
      uniforms.uUnderbase.value = underbase ? 1 : 0
    },
  }
}
