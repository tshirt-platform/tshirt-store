import { describe, expect, it, vi } from "vitest"
import { nextScale, rasterScale } from "../image-codec"
import { embedSceneImages, restoreSceneImages } from "../scene-images"

const blobUrl = (bytes: number, type = "image/png") =>
  URL.createObjectURL(new Blob([new Uint8Array(bytes).fill(200)], { type }))

const image = (src: string, over: Record<string, unknown> = {}) => ({
  type: "Image", src, width: 100, height: 80, cropX: 0, cropY: 0, scaleX: 0.5, scaleY: 0.5, left: 7, ...over,
})

const scene = (...objects: unknown[]) => JSON.stringify({ version: "7.2.0", objects })
const size = async (url: string) => (await (await fetch(url)).blob()).size

describe("scene images", () => {
  it("brings uploaded pictures back after a save, byte for byte", async () => {
    const stored = await embedSceneImages(scene(image(blobUrl(70_000, "image/jpeg")), { type: "Textbox", text: "Áo" }))
    expect(stored).not.toContain("blob:")

    const opened = JSON.parse(restoreSceneImages(stored))
    expect(opened.images).toBeUndefined()
    expect(opened.objects[1]).toEqual({ type: "Textbox", text: "Áo" })
    const back = await (await fetch(opened.objects[0].src)).blob()
    expect(back.type).toBe("image/jpeg")
    expect(new Uint8Array(await back.arrayBuffer())).toEqual(new Uint8Array(70_000).fill(200))
  })

  it("stores a duplicated picture once, also inside a group", async () => {
    const src = blobUrl(30_000)
    const stored = await embedSceneImages(scene(image(src), { type: "Group", objects: [image(src)] }))
    expect(Object.keys(JSON.parse(stored).images)).toHaveLength(1)

    const { objects } = JSON.parse(restoreSceneImages(stored))
    expect(objects[0].src).toMatch(/^blob:/)
    expect(objects[1].objects[0].src).toBe(objects[0].src)
  })

  it("leaves scenes without uploads alone", async () => {
    const json = scene(image("http://localhost:3000/templates/a.svg"))
    expect(await embedSceneImages(json)).toBe(json)
    expect(restoreSceneImages(json)).toBe(json)
  })

  it("re-encodes only the picture that does not fit, and keeps its printed size", async () => {
    const shrink = vi.fn(async (_url: string, type: string, max: number) => ({
      blob: new Blob([new Uint8Array(max)], { type }), scaleX: 0.5, scaleY: 0.5,
    }))
    const small = blobUrl(5_000)
    const stored = await embedSceneImages(scene(image(blobUrl(200_000), { cropX: 10 }), image(small)), 100_000, shrink)

    expect(shrink).toHaveBeenCalledTimes(1)
    expect(new Blob([stored]).size).toBeLessThanOrEqual(100_000)
    const { objects } = JSON.parse(restoreSceneImages(stored))
    expect(objects[0]).toMatchObject({ width: 50, height: 40, cropX: 5, scaleX: 1, scaleY: 1, left: 7 })
    expect(objects[1]).toMatchObject({ width: 100, scaleX: 0.5 })
    expect(await size(objects[1].src)).toBe(5_000)
  })

  it("turns a drawing into pixels at print size, whatever size the file states", () => {
    expect(150 * rasterScale("image/svg+xml", 150, 75)).toBe(4000)
    expect(rasterScale("image/svg+xml", 6000, 3000)).toBe(1)
    expect(rasterScale("image/png", 150, 75)).toBe(1)
  })

  it("never asks for more pixels than a WebP file can hold", () => {
    expect(20000 * rasterScale("image/png", 20000, 2000)).toBe(16383)
    expect(18898 * rasterScale("image/svg+xml", 900, 18898)).toBe(16383)
  })

  it("gives up no more pixels than the size limit asks for", () => {
    expect(nextScale(1, 4_000_000, 2_000_000)).toBeCloseTo(0.69, 2)
    expect(nextScale(0.7, 2_010_000, 2_000_000)).toBeCloseTo(0.665, 3)
    expect(nextScale(1, 100_000_000, 1_000)).toBe(0.2)
  })

  it("explains a design that cannot be made to fit", async () => {
    await expect(embedSceneImages(scene(image(blobUrl(9_000))), 5_000, async () => null)).rejects.toThrow(/quá lớn/)
  })
})
