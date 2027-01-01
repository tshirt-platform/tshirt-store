import * as THREE from "three"
import { brandColor } from "@/lib/site/palette"

/**
 * The scene is drawn like a two-pass print: flat colour, halftone dots for shade, an ink outline.
 * These are the shop's own colours. They can be read while this loads, as the scene is only imported in a page that is there.
 */
export const INK = brandColor("ink")
export const PINK = brandColor("accent")
export const LEAF = brandColor("leaf")
export const SUN = brandColor("sun")
export const PAPER = brandColor("stage")
/** Not the shop's: the same in every palette, so that the scene has enough colours to tell things apart */
export const WHITE = "#fbfcf8"
export const ORANGE = "#ff7a3d"
export const CYAN = "#29b6e8"

/** Shared by every material, set when the canvas is resized */
export const screen = {
  dot: { value: 7 },
  size: { value: new THREE.Vector2(1, 1) },
  line: { value: 2.2 },
}

const SHADE = new THREE.Vector3(0.4, 0.2, 0.44)
const NO_SHADE = new THREE.Vector3(1, 1, 1)

const HALFTONE = `
vec3 dc = max(diffuseColor.rgb, vec3(.0015));
float lit = dot(reflectedLight.directDiffuse, vec3(1.)) / dot(dc, vec3(1.));
float dark = 1. - smoothstep(uLow, uHigh, lit);
vec2 q = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / uDot;
float radius = sqrt(dark) * .74, soft = .75 / uDot;
float dots = (1. - smoothstep(radius - soft, radius + soft, length(fract(q) - .5))) * step(.02, dark);
vec3 outgoingLight = mix(dc, dc * uShade, dots);
#include <opaque_fragment>`

export interface InkOptions {
  side?: THREE.Side
  /** Light below `low` is full shade, above `high` none */
  low?: number
  high?: number
  /** One colour whatever the light */
  flat?: boolean
  uniforms?: Record<string, THREE.IUniform>
  /** Extra GLSL; materials with different code need different keys */
  code?: { key: string; vertexHead: string; vertexBody: string; fragmentHead: string; color: string }
}

export function ink(color: THREE.ColorRepresentation, options: InkOptions = {}): THREE.MeshLambertMaterial {
  const { side = THREE.FrontSide, low = 0.1, high = 0.62, flat = false, uniforms = {}, code } = options
  const material = new THREE.MeshLambertMaterial({ color, side })
  const own = {
    uShade: { value: flat ? NO_SHADE : SHADE },
    uLow: { value: low },
    uHigh: { value: high },
    uDot: screen.dot,
    ...uniforms,
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own)
    shader.fragmentShader =
      `uniform vec3 uShade; uniform float uLow, uHigh, uDot;\n${code?.fragmentHead ?? ""}` +
      shader.fragmentShader
        .replace(/vec3 outgoingLight = [^;]+;/, "")
        .replace("#include <opaque_fragment>", HALFTONE)
        .replace("#include <map_fragment>", code?.color ?? "#include <map_fragment>")
    if (!code) return
    shader.vertexShader =
      code.vertexHead + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${code.vertexBody}`)
  }
  material.customProgramCacheKey = () => code?.key ?? "ink"
  return material
}

/** The back faces pushed outward by the same width in pixels at any distance */
export const outline = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { size: screen.size, width: screen.line, color: { value: new THREE.Color(INK) } },
  vertexShader: `
uniform vec2 size; uniform float width;
void main() {
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  vec3 n = normalize(normalMatrix * normal);
  p.xy += n.xy / max(length(n.xy), .15) * width * 2. / size * p.w;
  p.z += .0004 * p.w;
  gl_Position = p;
}`,
  fragmentShader: `
uniform vec3 color;
void main() {
  gl_FragColor = vec4(color, 1.);
  #include <colorspace_fragment>
}`,
})
