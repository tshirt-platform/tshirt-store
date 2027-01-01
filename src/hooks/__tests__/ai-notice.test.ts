import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }))
vi.mock("sonner", () => ({ toast }))

import { openPanel, tell } from "@/hooks/ai-notice"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"

const show = vi.fn()
const preventDefault = vi.fn()
const panel = () => useEditorUi.getState().panel
const idOf = (call: number) => toast.mock.calls[call][1].id

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal("window", { innerWidth: 360 })
  useAiPictures.setState({ phase: "done" })
  useDesignStore.setState({ exporting: false })
  useEditorUi.setState({ panel: null, saving: false, editor: { hidden: true, busy: false, show } })
})
afterEach(() => vi.unstubAllGlobals())

describe("the notice that pictures are ready", () => {
  it("leaves the preview for the panel", () => {
    openPanel({ preventDefault })
    expect(show).toHaveBeenCalled()
    expect(panel()).toBe("ai")
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it.each([
    ["saved to the cart", () => useEditorUi.setState({ saving: true })],
    ["loaded into the preview", () => useEditorUi.setState({ editor: { hidden: true, busy: true, show } })],
    ["exported", () => useDesignStore.setState({ exporting: true })],
  ])("stays and changes nothing while the design is being %s", (_, arrange) => {
    arrange()
    openPanel({ preventDefault })
    expect(preventDefault).toHaveBeenCalled()
    expect(show).not.toHaveBeenCalled()
    expect(panel()).toBeNull()
  })

  it("gives its hints ids of their own, so they do not go with it", async () => {
    await tell(Promise.resolve(true))
    useEditorUi.setState({ editor: null })
    openPanel({ preventDefault })
    expect(idOf(1)).not.toBe(idOf(0))
  })

  it("is not needed while the panel is in view, and is behind the preview", async () => {
    useEditorUi.setState({ panel: "ai", editor: { hidden: false, busy: false, show } })
    await tell(Promise.resolve(true))
    expect(toast).not.toHaveBeenCalled()
    useEditorUi.setState({ editor: { hidden: true, busy: false, show } })
    await tell(Promise.resolve(true))
    expect(toast).toHaveBeenCalledTimes(1)
  })
})
