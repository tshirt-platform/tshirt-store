import { beforeEach, describe, expect, it, vi } from "vitest"

const { phases, toast, collectSides, fetchMockups, create } = vi.hoisted(() => ({
  phases: [] as string[], toast: { error: vi.fn() }, collectSides: vi.fn(), fetchMockups: vi.fn(), create: vi.fn(),
}))
// The hook runs once here, outside a component: what matters is which states it asks for
vi.mock("react", async (actual) => ({
  ...(await actual<typeof import("react")>()),
  useState: (first: unknown) => [first, (next: { phase: string }) => void phases.push(next.phase)],
  useRef: (current: unknown) => ({ current }),
  useCallback: (f: unknown) => f,
  useEffect: () => undefined,
}))
vi.mock("sonner", () => ({ toast }))
vi.mock("@/lib/design/collect", () => ({ collectSides, EMPTY_DESIGN_MESSAGE: "empty" }))
vi.mock("@/lib/mockup/api", () => ({ fetchMockups }))
vi.mock("@/lib/mockup/artwork", () => ({ placeArtwork: async () => ({ canvas: {} }) }))
vi.mock("@/lib/mockup/renderer", () => ({ MockupRenderer: { create } }))
vi.mock("@/lib/print/garment", () => ({ layoutForGarment: () => null, sidesOf: () => ["front"] }))
vi.mock("@/lib/store/design.store", () => ({ useDesignStore: { getState: () => ({ garment: { config: {} } }) } }))

import { usePreview } from "@/hooks/usePreview"

const MOCKUPS = { front: [{}], back: [] }
beforeEach(() => {
  vi.clearAllMocks()
  phases.length = 0
  vi.stubGlobal("window", { innerWidth: 1280 })
  collectSides.mockResolvedValue([{ side: "front", png: null }])
  fetchMockups.mockResolvedValue(MOCKUPS)
  create.mockReturnValue({ setArtwork: vi.fn(), dispose: vi.fn() })
})

describe("usePreview", () => {
  it("opens", async () => {
    await usePreview().open()
    expect(phases).toEqual(["loading", "ready"])
  })

  it("does not come back once it was closed while it was being made", async () => {
    const { open, close } = usePreview()
    fetchMockups.mockImplementation(async () => {
      close()
      return MOCKUPS
    })
    await open()
    expect(phases).toEqual(["loading", "closed"])
    expect(create).not.toHaveBeenCalled()
  })

  it("says nothing about a failure after it was closed", async () => {
    const { open, close } = usePreview()
    fetchMockups.mockImplementation(async () => {
      close()
      throw new Error("away")
    })
    await open()
    expect(toast.error).not.toHaveBeenCalled()
    expect(phases).toEqual(["loading", "closed"])
  })

  it("opens again afterwards", async () => {
    const { open, close } = usePreview()
    close()
    await open()
    expect(phases.at(-1)).toBe("ready")
  })
})
