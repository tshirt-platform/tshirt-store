import type { DesignSide } from "@tshirt-platform/shared"
import { fetchLayer } from "./api"
import { luminance, toLinearRgb } from "./color"
import { createProgram, dataTexture, imageTexture, tileTexture, type ImageKind } from "./gl"
import { KNIT_SIZE, knitTile, pixelsPerMm } from "./knit"
import { buildLookup } from "./mesh"
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./shader"
import type { Mockup, MockupFile, View } from "./types"

interface Layers {
  cloth: WebGLTexture
  plate: WebGLTexture
  maps: WebGLTexture
  front: WebGLTexture | null
  lookup: WebGLTexture
}

export interface DrawOptions {
  mockup: Mockup
  side: DesignSide
  hex: string
  view: View
  width: number
  height: number
}

/** Draws mockups on the visitor's graphics card. One hidden canvas serves every picture on the page */
export class MockupRenderer {
  private readonly program: WebGLProgram
  private readonly uniforms = new Map<string, WebGLUniformLocation | null>()
  private readonly loading = new Map<string, Promise<void>>()
  private readonly layers = new Map<string, Layers>()
  private readonly art: Partial<Record<DesignSide, WebGLTexture>> = {}
  private readonly blank: WebGLTexture
  /** By pixels per millimetre: photos of about the same scale share one */
  private readonly knits = new Map<number, WebGLTexture>()
  /** Photos that may stay in memory; null until the first keep() */
  private wanted: string[] | null = null
  private disposed = false

  private constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly canvas: HTMLCanvasElement,
    private readonly maxPhotoWidth: number
  ) {
    this.program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER)
    gl.useProgram(this.program)
    const empty = document.createElement("canvas")
    empty.width = empty.height = 1
    this.blank = imageTexture(gl, empty, "artwork")
  }

  /** Null when this browser cannot do it; the caller shows pictures made on the server instead */
  static create(maxPhotoWidth: number, onLost: () => void): MockupRenderer | null {
    const canvas = document.createElement("canvas")
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false })
    if (!gl) return null
    canvas.addEventListener("webglcontextlost", onLost)
    try {
      return new MockupRenderer(gl, canvas, maxPhotoWidth)
    } catch {
      return null
    }
  }

  load(mockup: Mockup): Promise<void> {
    const known = this.loading.get(mockup.id)
    if (known) return known
    const task = this.fetchLayers(mockup).catch((e: unknown) => {
      this.loading.delete(mockup.id) // let a later attempt try again
      throw e
    })
    this.loading.set(mockup.id, task)
    return task
  }

  private async fetchLayers(mockup: Mockup): Promise<void> {
    const scale = Math.min(1, this.maxPhotoWidth / mockup.width)
    const texture = async (file: MockupFile, kind: ImageKind, cells = 1) => {
      const blob = await fetchLayer(mockup, file)
      const resize = scale < 1 ? { resizeWidth: Math.round(mockup.width * scale) * cells, resizeQuality: "high" as const } : {}
      const bitmap = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none", ...resize })
      if (this.disposed) throw new Error("The preview was closed")
      const made = imageTexture(this.gl, bitmap, kind)
      bitmap.close()
      return made
    }
    const [cloth, plate, maps, front] = await Promise.all([
      texture("cloth", "photo"),
      texture("plate", "photo"),
      texture("maps", "grey", 2),
      mockup.front ? texture("front", "photo") : null,
    ])
    const { width, height, data } = buildLookup(mockup)
    this.layers.set(mockup.id, { cloth, plate, maps, front, lookup: dataTexture(this.gl, width, height, data) })
    if (this.wanted && !this.wanted.includes(mockup.id)) this.drop(mockup.id)
  }

  /** Frees the photos that are not in the list: each takes some 80 MB of video memory */
  keep(ids: string[]): void {
    this.wanted = ids
    for (const id of [...this.layers.keys()]) if (!ids.includes(id)) this.drop(id)
  }

  private drop(id: string): void {
    Object.values(this.layers.get(id) ?? {}).forEach((t: WebGLTexture | null) => this.gl.deleteTexture(t))
    this.layers.delete(id)
    this.loading.delete(id)
  }

  /** The design of one side, covering the whole mockup area (see placeArtwork) */
  setArtwork(side: DesignSide, artwork: HTMLCanvasElement): void {
    this.gl.deleteTexture(this.art[side] ?? null)
    this.art[side] = imageTexture(this.gl, artwork, "artwork")
  }

  /** Copies the picture to `out`. False while the photo is still loading */
  draw(out: HTMLCanvasElement, { mockup, side, hex, view, width, height }: DrawOptions): boolean {
    const { gl, canvas } = this
    const layers = this.layers.get(mockup.id)
    if (!layers || this.disposed) return false
    if (canvas.width < width || canvas.height < height) {
      canvas.width = Math.max(canvas.width, width)
      canvas.height = Math.max(canvas.height, height)
    }
    gl.viewport(0, canvas.height - height, width, height)

    const textures: [string, WebGLTexture][] = [
      ["uCloth", layers.cloth],
      ["uPlate", layers.plate],
      ["uMaps", layers.maps],
      ["uArt", this.art[side] ?? this.blank],
      ["uFront", layers.front ?? this.blank],
      ["uLookup", layers.lookup],
      ["uKnit", this.knit(mockup)],
    ]
    textures.forEach(([name, texture], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.uniform1i(this.at(name), unit)
    })
    const color = toLinearRgb(hex)
    gl.uniform3fv(this.at("uColor"), color)
    gl.uniform3fv(this.at("uTint"), mockup.tint)
    gl.uniform1f(this.at("uWhite"), Math.min(1, Math.max(0, (luminance(color) - 0.72) / 0.15)))
    gl.uniform1f(this.at("uDark"), mockup.dark ? 1 : 0)
    gl.uniform1f(this.at("uLit"), mockup.lit)
    gl.uniform2fv(this.at("uAway"), mockup.away)
    gl.uniform4f(this.at("uView"), view.x, view.y, view.w, view.h)
    gl.uniform2f(this.at("uPhoto"), mockup.width, mockup.height)
    gl.uniform2f(this.at("uOut"), width, height)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    if (out.width !== width || out.height !== height) {
      out.width = width
      out.height = height
    }
    out.getContext("2d")?.drawImage(canvas, 0, 0, width, height, 0, 0, width, height)
    return true
  }

  private knit(mockup: Mockup): WebGLTexture {
    const perMm = pixelsPerMm(mockup.mesh, mockup.width)
    const made = this.knits.get(perMm) ?? tileTexture(this.gl, KNIT_SIZE, knitTile(perMm))
    this.knits.set(perMm, made)
    return made
  }

  private at(name: string): WebGLUniformLocation | null {
    if (!this.uniforms.has(name)) this.uniforms.set(name, this.gl.getUniformLocation(this.program, name))
    return this.uniforms.get(name) ?? null
  }

  dispose(): void {
    this.disposed = true
    this.gl.getExtension("WEBGL_lose_context")?.loseContext()
  }
}
