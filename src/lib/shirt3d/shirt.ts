import { MOCKUP_AREA, type DesignSide } from "@tshirt-platform/shared"
import { prefersStillness } from "@/lib/animate"
import { createProgram } from "@/lib/mockup/gl"
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./shader"

const MESH_URL = "/mockup/shirt.bin"
const STRIDE = 20
const TEXTURE_SIZE = 1024
/** Where the mockup area lies on the model's flat pattern, in cm from the top of the shoulder */
const AREA_TOP_CM: Record<DesignSide, number> = { front: 12.5, back: 6.5 }
const RADIANS_PER_WIDTH = 3.6

interface Mesh {
  vertices: ArrayBuffer
  triangles: ArrayBuffer
  count: number
}

let mesh: Promise<Mesh> | null = null
/** Fetched on first use, then shared by every shirt on the page */
function loadMesh(): Promise<Mesh> {
  mesh ??= fetch(MESH_URL)
    .then((res) => {
      if (!res.ok) throw new Error("The 3D shirt is unavailable")
      return res.arrayBuffer()
    })
    .then((file) => {
      const [length, count] = new Uint32Array(file.slice(0, 8))
      return { vertices: file.slice(8, 8 + length), triangles: file.slice(8 + length), count }
    })
    .catch((e: unknown) => {
      mesh = null
      throw e
    })
  return mesh
}

/** The shader works in gamma 2.2; black cloth still shows its folds */
function clothColor(hex: string): number[] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0.004, (v / 255) ** 2.2 * 0.92))
}

export interface Shirt3D {
  setColor(hex: string): void
  setArtwork(side: DesignSide, artwork: HTMLCanvasElement): void
  turnBy(radians: number): void
  destroy(): void
}

/** A shirt that turns when dragged, drawn into `canvas`. Null when the browser has no WebGL */
export async function mountShirt3D(canvas: HTMLCanvasElement, options: { hex: string; yaw: number; fit: number }): Promise<Shirt3D | null> {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true })
  if (!gl || !gl.getExtension("OES_standard_derivatives")) return null
  const { vertices, triangles, count } = await loadMesh()
  const program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER)
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW)
  const attributes: [string, number, number, number][] = [
    ["position", 3, gl.SHORT, 0],
    ["occlusion", 1, gl.UNSIGNED_BYTE, 6],
    ["back", 1, gl.UNSIGNED_BYTE, 7],
    ["normal", 3, gl.BYTE, 8],
    ["pattern", 2, gl.SHORT, 12],
    ["seams", 3, gl.UNSIGNED_BYTE, 16],
  ]
  for (const [name, size, type, offset] of attributes) {
    const at = gl.getAttribLocation(program, name)
    if (at < 0) continue
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, size, type, true, STRIDE, offset)
  }

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const [turnAt, fitAt, colorAt] = [uniform("uTurn"), uniform("uFit"), uniform("uColor")]
  const [widthCm, heightCm] = [MOCKUP_AREA.widthMm / 10, MOCKUP_AREA.heightMm / 10]
  gl.uniform4f(uniform("uFrontArea"), -widthCm / 2, AREA_TOP_CM.front, widthCm, heightCm)
  gl.uniform4f(uniform("uBackArea"), -widthCm / 2, AREA_TOP_CM.back, widthCm, heightCm)
  gl.uniform1i(uniform("uFront"), 0)
  gl.uniform1i(uniform("uBack"), 1)

  function upload(unit: number, source: HTMLCanvasElement | null): void {
    if (!gl) return
    // A square power of two: WebGL 1 makes smaller copies of nothing else
    const sheet = document.createElement("canvas")
    sheet.width = sheet.height = source ? TEXTURE_SIZE : 1
    const ctx = sheet.getContext("2d")
    if (source && ctx) {
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(source, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
    }
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, textures[unit])
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }
  const textures = [gl.createTexture(), gl.createTexture()]
  upload(0, null)
  upload(1, null)

  let color = clothColor(options.hex)
  let target = color
  let yaw = options.yaw
  let speed = 0
  let drag: { x: number; yaw: number; at: number; last: number } | null = null
  let frame = 0
  let before = 0

  function draw(now: number): void {
    frame = 0
    if (!gl) return
    const dt = Math.min(0.05, (now - before) / 1000 || 0.016)
    before = now
    if (!drag && Math.abs(speed) > 0.02) {
      yaw += speed * dt
      speed *= Math.exp(-3.2 * dt)
    }
    const ease = prefersStillness() ? 1 : 1 - Math.exp(-7 * dt)
    color = color.map((c, i) => c + (target[i] - c) * ease)

    const ratio = Math.min(2, devicePixelRatio || 1)
    const [w, h] = [canvas.clientWidth, canvas.clientHeight].map((v) => Math.max(1, Math.round(v * ratio)))
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h })
    gl.viewport(0, 0, w, h)
    const fit = options.fit * Math.min(w / 88, h / 92) * 2
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)]
    gl.uniformMatrix3fv(turnAt, false, [cos, 0, -sin, 0, 1, 0, sin, 0, cos])
    gl.uniform2f(fitAt, fit / w, fit / h)
    gl.uniform3fv(colorAt, color)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
    if (Math.abs(speed) > 0.02 || color.some((c, i) => Math.abs(c - target[i]) > 2e-4)) wake()
  }
  function wake(): void {
    frame ||= requestAnimationFrame(draw)
  }

  const listening = new AbortController()
  const on = <K extends "pointerdown" | "pointermove" | "pointerup" | "pointercancel">(type: K, fn: (e: PointerEvent) => void) =>
    canvas.addEventListener(type, fn, { signal: listening.signal })
  on("pointerdown", (e) => {
    drag = { x: e.clientX, yaw, at: e.timeStamp, last: e.clientX }
    speed = 0
    canvas.setPointerCapture(e.pointerId)
  })
  on("pointermove", (e) => {
    if (!drag) return
    const perPixel = RADIANS_PER_WIDTH / canvas.clientWidth
    yaw = drag.yaw + (e.clientX - drag.x) * perPixel
    speed = 0.6 * speed + (0.4 * (e.clientX - drag.last) * perPixel * 1000) / Math.max(1, e.timeStamp - drag.at)
    Object.assign(drag, { at: e.timeStamp, last: e.clientX })
    wake()
  })
  const release = () => {
    drag = null
    if (prefersStillness()) speed = 0
    wake()
  }
  on("pointerup", release)
  on("pointercancel", release)
  const resized = new ResizeObserver(wake)
  resized.observe(canvas)
  wake()

  return {
    setColor(hex) {
      target = clothColor(hex)
      wake()
    },
    setArtwork(side, artwork) {
      upload(side === "front" ? 0 : 1, artwork)
      wake()
    },
    turnBy(radians) {
      speed = 0
      yaw += radians
      wake()
    },
    destroy() {
      cancelAnimationFrame(frame)
      resized.disconnect()
      listening.abort()
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    },
  }
}
