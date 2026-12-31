import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { toast, addTemplate } = vi.hoisted(() => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }), addTemplate: vi.fn(async () => undefined) }))
vi.mock("sonner", () => ({ toast }))
vi.mock("@/lib/canvas/add", () => ({ addTemplate, addSentence: vi.fn(), addFile: vi.fn(), addText: vi.fn() }))

import { startFromLink } from "@/hooks/useAddToDesign"
import { useDesignStore } from "@/lib/store/design.store"
import { useTemplates } from "@/lib/store/templates.store"

const team = { id: "team", name: "Áo đội", cloth: "Đỏ", kind: "text" as const, lines: [] }
const replaceState = vi.fn()
const open = (query: string) => vi.stubGlobal("window", { location: { href: `http://localhost/design/p${query}` }, history: { replaceState } })

beforeEach(() => {
  vi.clearAllMocks()
  useDesignStore.setState({ canvas: {}, layout: {}, garment: { color: {} } } as never)
})
afterEach(() => vi.unstubAllGlobals())

describe("a link with ?template=", () => {
  it("adds the template once", () => {
    open("?template=team&size=M")
    useTemplates.setState({ templates: [team], current: true })
    expect(startFromLink()).toBe(true)
    expect(addTemplate).toHaveBeenCalledWith(expect.anything(), team)
    expect(String(replaceState.mock.calls[0][2])).toBe("http://localhost/design/p?size=M")
  })

  it("is used up when the shop no longer has it", () => {
    open("?template=team")
    useTemplates.setState({ templates: [], current: true })
    expect(startFromLink()).toBe(false)
    expect(replaceState).toHaveBeenCalled()
    expect(toast.mock.calls[0][0]).toMatch(/Không mở được mẫu/)
  })

  it("stays in the address while the backend is away, and asks for a reload", () => {
    open("?template=team")
    useTemplates.setState({ templates: [], current: false })
    expect(startFromLink()).toBe(false)
    expect(replaceState).not.toHaveBeenCalled()
    expect(toast.mock.calls[0][0]).toMatch(/tải lại trang/)
  })
})
