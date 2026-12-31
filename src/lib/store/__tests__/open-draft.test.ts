import type { Canvas } from "fabric"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { until } from "@/lib/abort"
import { restoreCanvas } from "@/lib/canvas/scene"
import { SceneBroken } from "@/lib/canvas/scene-broken"
import { checkScene } from "@/lib/design/open-saved"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { useDesignStore } from "../design.store"

interface FakeCanvas {
  scene: string
}

vi.mock("@/lib/env", () => ({ env: {} }))
vi.mock("@/lib/canvas/scene", () => ({
  dyeCanvas: vi.fn(),
  applyScene: vi.fn(async (canvas: FakeCanvas) => void (canvas.scene = "")),
  restoreCanvas: vi.fn(),
  serializeCanvas: (canvas: FakeCanvas) => canvas.scene,
}))

const store = () => useDesignStore.getState()
const colorOf = (name: string) => store().garment!.config.colors.find((c) => c.name === name)!
let canvas: FakeCanvas

beforeEach(() => {
  vi.mocked(restoreCanvas).mockReset()
  vi.mocked(restoreCanvas).mockImplementation(async (c, json) => void ((c as unknown as FakeCanvas).scene = json))
  const blank = { scene: "", getObjects: () => [], getActiveObjects: () => [], discardActiveObject: () => {}, remove: () => {} }
  canvas = blank
  store().setGarment(resolveGarment({ productId: "p", search: { color: "Trắng" } }))
  store().setCanvas(blank as unknown as Canvas)
  store().saveSnapshot()
})

const untouched = { frontJson: "", backJson: null, side: "front", historyIndex: 0, garment: { color: { name: "Trắng" } } }

describe("opening a saved design", () => {
  it("brings both sides and the cloth colour as one step", async () => {
    await store().loadSides({ front: "f", back: "b" }, { color: colorOf("Đen") })
    expect(store()).toMatchObject({ frontJson: "f", backJson: "b", garment: { color: { name: "Đen" } } })
    expect(store().history).toHaveLength(1)
  })

  it("leaves nothing behind when drawing it fails", async () => {
    vi.mocked(restoreCanvas).mockImplementation(async (c) => {
      ;(c as unknown as FakeCanvas).scene = "half"
      throw new SceneBroken()
    })
    await expect(store().loadSides({ front: "f", back: "b" }, { color: colorOf("Đen") })).rejects.toThrow(SceneBroken)
    expect(store()).toMatchObject(untouched)
    expect(store().history).toHaveLength(1)
    expect(canvas.scene).toBe("")
  })

  it("comes back to the side that was in view", async () => {
    vi.mocked(restoreCanvas).mockRejectedValue(new Error("no"))
    await expect(store().loadSides({ back: "b" })).rejects.toThrow("no")
    expect(store()).toMatchObject(untouched)
  })

  it("can be called off while something in it hangs, and the next thing is not held up", async () => {
    const work = new AbortController()
    vi.mocked(restoreCanvas).mockImplementation((_c, _j, _l, _color, signal) => until(new Promise<void>(() => undefined), signal))
    const opening = store().loadSides({ front: "f", back: "b" }, { color: colorOf("Đen"), signal: work.signal })
    await Promise.resolve()
    work.abort()
    await expect(opening).rejects.toThrow()
    expect(store()).toMatchObject(untouched)
    await store().setSide("back")
    expect(store().side).toBe("back")
  })

  it("does not start when it was called off before its turn", async () => {
    await expect(store().loadSides({ front: "f" }, { signal: AbortSignal.abort() })).rejects.toThrow()
    expect(store()).toMatchObject(untouched)
  })
})

describe("an editor that was left", () => {
  const hang = () => vi.mocked(restoreCanvas).mockImplementation(() => new Promise<void>(() => undefined))
  const next = () => {
    const blank = { scene: "", getObjects: () => [], getActiveObjects: () => [], discardActiveObject: () => {}, remove: () => {} }
    store().setCanvas(null)
    store().setGarment(resolveGarment({ productId: "p", search: { color: "Trắng" } }))
    store().setCanvas(blank as unknown as Canvas)
    store().saveSnapshot()
  }

  it("does not hold up the next one with what hangs in it", async () => {
    hang()
    void store().loadSides({ front: "old" })
    await Promise.resolve()
    next()
    vi.mocked(restoreCanvas).mockImplementation(async (c, json) => void ((c as unknown as FakeCanvas).scene = json))
    await store().loadSides({ front: "new" })
    expect(store().frontJson).toBe("new")
    await store().startAfresh()
    expect(store().frontJson).toBe("")
  })

  it("never draws what was still waiting there on the next one", async () => {
    let free = () => {}
    vi.mocked(restoreCanvas).mockImplementation(() => new Promise<void>((r) => (free = r)))
    void store().loadSides({ front: "old" })
    const waiting = store().loadSides({ front: "older" })
    await Promise.resolve()
    next()
    free()
    expect(await waiting).toEqual([])
    expect(store()).toMatchObject({ frontJson: "", exporting: false })
  })

  it("can be called off while still waiting for its turn", async () => {
    hang()
    void store().loadSides({ front: "a" })
    const work = new AbortController()
    const waiting = store().loadSides({ front: "b" }, { signal: work.signal })
    work.abort()
    await expect(waiting).rejects.toThrow()
  })
})

describe("starting afresh", () => {
  it("clears both sides, lets go of the draft, and can be undone", async () => {
    await store().loadSides({ front: "f", back: "b" })
    useDesignStore.setState({ draftId: "d" })
    await store().startAfresh()
    expect(store()).toMatchObject({ frontJson: "", backJson: null, draftId: null, side: "front" })
    await store().undo()
    expect(store()).toMatchObject({ frontJson: "f", backJson: "b" })
  })
})

describe("checkScene", () => {
  it("knows a scene from anything else", () => {
    expect(checkScene('{"objects":[]}')).toBe('{"objects":[]}')
    for (const bad of ["", "{", "null", "[]", '{"objects":1}', "<html>"]) expect(() => checkScene(bad)).toThrow(SceneBroken)
  })
})
