import type { Canvas } from "fabric"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { polo } from "@/lib/print/__tests__/fixture"
import { useDesignStore } from "../design.store"

/** A canvas reduced to the scene it shows */
interface FakeCanvas {
  scene: string
}

vi.mock("@/lib/canvas/scene", () => ({
  dyeCanvas: vi.fn(),
  applyScene: vi.fn(async (canvas: FakeCanvas) => void (canvas.scene = "")),
  restoreCanvas: vi.fn(async (canvas: FakeCanvas, json: string) => {
    await new Promise((done) => setTimeout(done, 1))
    canvas.scene = json
  }),
  serializeCanvas: (canvas: FakeCanvas) => canvas.scene,
}))

const store = () => useDesignStore.getState()

function open(): FakeCanvas {
  const canvas = {
    scene: "",
    getObjects: () => [],
    getActiveObjects: () => [],
    discardActiveObject: () => {},
    remove: () => {},
    requestRenderAll: () => {},
  }
  store().setGarment(resolveGarment({ productId: "p" }))
  store().setCanvas(canvas as unknown as Canvas)
  store().saveSnapshot()
  return canvas
}

function draw(canvas: FakeCanvas, scene: string) {
  canvas.scene = scene
  store().saveSnapshot()
}

beforeEach(() => {
  useDesignStore.setState({ canvas: null, garment: null, layout: null, side: "front", history: [], historyIndex: -1, frontJson: null, backJson: null })
})

describe("design store without a canvas", () => {
  it("ignores everything that needs one", async () => {
    store().setGarment(resolveGarment({ productId: "p" }))
    store().saveSnapshot()
    await store().setSide("back")
    await store().undo()
    await store().loadSides({ front: "{}" })
    expect(store()).toMatchObject({ side: "front", historyIndex: -1, history: [], frontJson: null })
  })

  it("setGarment derives the front layout and starts a new design", () => {
    useDesignStore.setState({ side: "back", frontJson: "{}" })
    store().setGarment(resolveGarment({ productId: "prod_9", search: { variantId: "variant_3", color: "Đen" } }))
    expect(store()).toMatchObject({ side: "front", frontJson: null, garment: { productId: "prod_9", variantId: "variant_3" } })
    expect(store().layout?.area.topOffsetMm).toBe(120)
  })

  it("changes colour", () => {
    store().setGarment(resolveGarment({ productId: "p" }))
    store().setColor(store().garment!.config.colors.find((c) => c.name === "Navy")!)
    expect(store().garment?.color.hex).toBe("#1F2A44")
  })
})

describe("undo", () => {
  it("goes back and forward one step at a time", async () => {
    const canvas = open()
    draw(canvas, "a")
    draw(canvas, "b")
    await store().undo()
    expect(canvas.scene).toBe("a")
    await store().redo()
    expect(canvas.scene).toBe("b")
  })

  it("survives a look at the other side, and returns to the side the work was on", async () => {
    const canvas = open()
    draw(canvas, "a")
    draw(canvas, "b")
    await store().setSide("back")
    expect(canvas.scene).toBe("")
    await store().undo()
    expect(store().side).toBe("front")
    expect(canvas.scene).toBe("a")
  })

  it("brings back the colour too", async () => {
    open()
    const first = store().garment!.color.name
    store().setColor(store().garment!.config.colors.find((c) => c.name === "Navy")!)
    await store().undo()
    expect(store().garment?.color.name).toBe(first)
  })

  it("leaves the colour alone while a cart line is being edited", async () => {
    const canvas = open()
    draw(canvas, "a")
    const navy = store().garment!.config.colors.find((c) => c.name === "Navy")!
    useDesignStore.setState({ garment: { ...store().garment!, color: navy, editLineItemId: "line_1" } })
    await store().undo()
    expect(store().garment?.color.name).toBe("Navy")
  })

  it("takes quick clicks one after another", async () => {
    const canvas = open()
    for (const scene of ["a", "b", "c"]) draw(canvas, scene)
    await Promise.all([store().undo(), store().undo()])
    expect(canvas.scene).toBe("a")
    expect(store().historyIndex).toBe(1)
  })

  it("does not record a step that changed nothing, and forgets what was undone", async () => {
    const canvas = open()
    draw(canvas, "a")
    draw(canvas, "a")
    expect(store().history).toHaveLength(2)
    draw(canvas, "b")
    await store().undo()
    draw(canvas, "c")
    expect(store().history.map((h) => h.front)).toEqual(["", "a", "c"])
  })
})

describe("exporting", () => {
  /** What exportSides does: every side passes over the canvas, then the one in view comes back */
  async function pass(canvas: FakeCanvas) {
    store().commitSide()
    const { frontJson, backJson } = store()
    const pause = () => new Promise((done) => setTimeout(done, 1))
    for (const scene of [frontJson, backJson, frontJson]) {
      canvas.scene = scene ?? ""
      await pause()
    }
    return [frontJson, backJson]
  }

  async function twoSides() {
    const canvas = open()
    draw(canvas, "front")
    await store().setSide("back")
    draw(canvas, "back")
    await store().setSide("front")
    return canvas
  }

  it("never takes one side for the other when exports, clicks and edits overlap", async () => {
    const canvas = await twoSides()
    const first = store().exportAlone(() => pass(canvas))
    expect(store().exporting).toBe(true)
    await new Promise((done) => setTimeout(done, 1))
    store().saveSnapshot()
    const second = store().exportAlone(() => pass(canvas))
    const turned = store().setSide("back")
    expect(await first).toEqual(["front", "back"])
    expect(await second).toEqual(["front", "back"])
    await turned
    expect(store()).toMatchObject({ exporting: false, side: "back", frontJson: "front", backJson: "back" })
    expect(canvas.scene).toBe("back")
  })

  it("is over after a failed export", async () => {
    await twoSides()
    await expect(store().exportAlone(() => Promise.reject(new Error("no")))).rejects.toThrow("no")
    expect(store().exporting).toBe(false)
    await store().undo()
    expect(store().backJson).not.toBe("back")
  })
})

describe("a product printed on one side", () => {
  it("has no other side to turn to, and drops what an old design had there", async () => {
    const canvas = open()
    store().setGarment(polo())
    await store().setSide("back")
    expect(store().side).toBe("front")
    expect(await store().loadSides({ front: "f", back: "b" })).toEqual(["back"])
    expect(store()).toMatchObject({ side: "front", frontJson: "f", backJson: null })
    expect(await store().loadSides({ back: "b" })).toEqual(["back"])
    expect(canvas.scene).toBe("f")
  })
})
