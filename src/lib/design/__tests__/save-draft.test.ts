import { beforeEach, describe, expect, it, vi } from "vitest"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { useDesignStore } from "@/lib/store/design.store"

const upload = vi.hoisted(() => ({ wait: Promise.resolve() as Promise<unknown>, ids: 0 }))
vi.mock("@/lib/env", () => ({ env: {} }))
vi.mock("../collect", () => ({
  warnAboutProblems: vi.fn(),
  collectSides: vi.fn(async (_m: undefined, onStart: (design: unknown) => void) => {
    onStart(useDesignStore.getState())
    return [{ side: "front", png: new Blob(), json: "{}" }]
  }),
}))
vi.mock("../upload", () => ({
  newDesignId: () => `new-${++upload.ids}`,
  uploadDesignFile: async () => upload.wait,
  uploadDesignScene: async () => "http://x/front/json",
}))

import { readDraft, saveDraft } from "../draft"
import { saveCurrentDraft } from "../save-draft"

const store = () => useDesignStore.getState()
const never = () => {
  throw new Error("nothing to ask")
}
const older = (designId: string) => saveDraft("p", { designId, sides: [{ side: "front", jsonUrl: "http://x/front/json" }], savedAt: 1 })
let arrive: () => void
let kept: Map<string, string>

beforeEach(() => {
  kept = new Map()
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
      removeItem: (k: string) => void kept.delete(k),
    },
  })
  upload.ids = 0
  upload.wait = new Promise((resolve) => (arrive = () => resolve(undefined)))
  store().setGarment(resolveGarment({ productId: "p", search: { color: "Trắng" } }))
})

/** Begins a save; once `underWay` it has got as far as the upload */
const start = (ask: Parameters<typeof saveCurrentDraft>[0] = never) => ({ saving: saveCurrentDraft(ask), underWay: new Promise((r) => setTimeout(r, 5)) })

describe("saving a draft", () => {
  it("makes the design on the canvas that draft", async () => {
    arrive()
    expect(await saveCurrentDraft(never)).toMatchObject({ kind: "saved" })
    expect(store().draftId).toBe("new-1")
    // Its own earlier self goes without a question
    expect(await saveCurrentDraft(never)).toMatchObject({ kind: "saved" })
    expect(readDraft("p")?.designId).toBe("new-2")
  })

  it("does not pass a design begun meanwhile off as the one it saved", async () => {
    const { saving, underWay } = start()
    await underWay
    await store().startAfresh()
    arrive()
    expect(await saving).toMatchObject({ kind: "saved" })
    expect(store().draftId).toBeNull()
    // So the next save has to ask before it takes the place of the first
    const ask = vi.fn(async () => false)
    expect(await saveCurrentDraft(ask)).toEqual({ kind: "kept" })
    expect(ask).toHaveBeenCalledOnce()
    expect(readDraft("p")?.designId).toBe("new-1")
  })

  it("nor one opened after leaving and coming back", async () => {
    const { saving, underWay } = start()
    await underWay
    store().setGarment(resolveGarment({ productId: "p" }))
    arrive()
    await saving
    expect(store().draftId).toBeNull()
  })

  it("keeps the colour it was saved in", async () => {
    const { saving, underWay } = start()
    await underWay
    store().setColor(store().garment!.config.colors.find((c) => c.name === "Đen")!)
    arrive()
    await saving
    expect(readDraft("p")?.color).toBe("Trắng")
  })

  it("asks again when another draft was stored during the upload", async () => {
    const late = start(async () => false)
    await late.underWay
    older("other")
    arrive()
    expect(await late.saving).toEqual({ kind: "kept" })
    expect(readDraft("p")?.designId).toBe("other")
  })

  it("says so when it is overtaken and nobody is there to ask", async () => {
    const { saving, underWay } = start(() => null)
    await underWay
    older("other")
    arrive()
    expect(await saving).toEqual({ kind: "overtaken" })
    expect(readDraft("p")?.designId).toBe("other")
  })

  it("is not a saved design when the browser will not remember it", async () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => null, setItem: () => { throw new Error("full") }, removeItem: () => {} } })
    arrive()
    expect(await saveCurrentDraft(never)).toEqual({ kind: "unremembered" })
    expect(store().draftId).toBeNull()
  })
})
