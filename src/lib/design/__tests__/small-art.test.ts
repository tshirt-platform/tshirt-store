import sharp from "sharp"
import { describe, expect, it, vi } from "vitest"
import { smallArt } from "../small-art"

const file = () => sharp({ create: { width: 1400, height: 2000, channels: 4, background: "#ff0000" } }).png().toBuffer()
const answer = (body: BodyInit | null, init?: ResponseInit) => vi.fn(async () => new Response(body, init))

describe("smallArt", () => {
  it("shrinks a print file once and keeps the copy", async () => {
    const load = answer(new Uint8Array(await file()))
    const [first, second] = await Promise.all([smallArt("a/front", load), smallArt("a/front", load)])
    expect(await sharp(first).metadata()).toMatchObject({ format: "webp", width: 700, height: 1000 })
    expect(second).toBe(first)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("passes a missing design on, and asks again the next time", async () => {
    await expect(smallArt("b/front", answer(null, { status: 404 }))).rejects.toMatchObject({ status: 404 })
    await expect(smallArt("b/front", answer(null, { status: 500 }))).rejects.toMatchObject({ status: 502 })
    await expect(smallArt("b/front", answer(new Uint8Array(await file())))).resolves.toBeInstanceOf(Buffer)
  })

  it("does not read a file that is too large", async () => {
    const load = answer("x", { headers: { "content-length": String(200 * 1024 * 1024) } })
    await expect(smallArt("c/front", load)).rejects.toMatchObject({ status: 502 })
  })

  it("works on two at a time and refuses a long queue", async () => {
    const [free, body] = [[] as (() => void)[], await file()]
    const load = vi.fn(async () => {
      await new Promise<void>((go) => free.push(go))
      return new Response(new Uint8Array(body))
    })
    const asked = Array.from({ length: 22 }, (_, i) => smallArt(`d${i}/front`, load))
    await expect(smallArt("late/front", load)).rejects.toMatchObject({ status: 503 })
    expect(load).toHaveBeenCalledTimes(2)
    const release = setInterval(() => free.splice(0).forEach((go) => go()), 1)
    expect(await Promise.all(asked)).toHaveLength(22)
    clearInterval(release)
    await expect(smallArt("late/front", answer(new Uint8Array(body)))).resolves.toBeInstanceOf(Buffer)
  })
})
