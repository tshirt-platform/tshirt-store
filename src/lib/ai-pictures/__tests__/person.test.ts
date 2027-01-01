import { afterEach, beforeEach, expect, it, vi } from "vitest"

const render = vi.fn()
const remove = vi.fn()
const place = { append: vi.fn() } as unknown as HTMLElement

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  render.mockReturnValue("widget")
  vi.stubGlobal("window", { turnstile: { render, remove } })
  vi.stubGlobal("document", {
    createElement: () => ({ remove: vi.fn() }),
    head: { append: (script: { onload: () => void }) => script.onload() },
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
/** A network that swallows the script */
const silence = () => vi.stubGlobal("document", { createElement: () => ({ remove: vi.fn() }), head: { append: vi.fn() } })

it("fails at once when the editor closes during a check", async () => {
  const { personToken, setPersonCheckPlace } = await import("../person")
  setPersonCheckPlace(place)
  const asked = personToken("site", vi.fn())
  await vi.waitFor(() => expect(render).toHaveBeenCalled())
  setPersonCheckPlace(null)
  await expect(asked).rejects.toThrow("đã đóng")
  expect(remove).toHaveBeenCalledWith("widget")
  await expect(personToken("site", vi.fn())).rejects.toThrow("đã đóng")
})

it("gives Cloudflare's word, and closing afterwards harms nothing", async () => {
  const { personToken, setPersonCheckPlace } = await import("../person")
  setPersonCheckPlace(place)
  render.mockImplementation((_, options) => {
    options.callback("word")
    return "widget"
  })
  await expect(personToken("site", vi.fn())).resolves.toBe("word")
  setPersonCheckPlace(null)
})

it("does not wait for Cloudflare's script forever", async () => {
  vi.useFakeTimers()
  silence()
  const { personToken, setPersonCheckPlace } = await import("../person")
  setPersonCheckPlace(place)
  const asked = expect(personToken("site", vi.fn())).rejects.toThrow("Chưa kiểm tra được")
  await vi.advanceTimersByTimeAsync(20_000)
  await asked
})

it("ends while the script is loading when the editor closes", async () => {
  silence()
  const { personToken, setPersonCheckPlace } = await import("../person")
  setPersonCheckPlace(place)
  const asked = personToken("site", vi.fn())
  setPersonCheckPlace(null)
  await expect(asked).rejects.toThrow("đã đóng")
  expect(render).not.toHaveBeenCalled()
})
