import { afterEach, beforeEach, expect, it, vi } from "vitest"

const render = vi.fn()
const remove = vi.fn()
const place = { append: vi.fn() } as unknown as HTMLElement

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  render.mockReturnValue("widget")
  vi.stubGlobal("window", {})
  vi.stubGlobal("document", {
    createElement: () => ({ remove: vi.fn() }),
    head: {
      append: (script: { onload: () => void }) => {
        vi.stubGlobal("window", { turnstile: { render, remove } })
        script.onload()
      },
    },
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
/** A network that swallows the script */
const silence = () => {
  const scripts: { src: string; onload: () => void; remove: () => void }[] = []
  vi.stubGlobal("window", {})
  vi.stubGlobal("document", { createElement: () => ({ remove: vi.fn() }), head: { append: (s: (typeof scripts)[number]) => scripts.push(s) } })
  return scripts
}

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

it("gives up on a silent script, tries another, and takes whichever arrives", async () => {
  vi.useFakeTimers()
  const scripts = silence()
  const { personToken, setPersonCheckPlace } = await import("../person")
  setPersonCheckPlace(place)
  const asked = expect(personToken("site", vi.fn())).rejects.toThrow("Chưa kiểm tra được")
  await vi.advanceTimersByTimeAsync(20_000)
  await asked
  expect(scripts[0].remove).toHaveBeenCalled()

  render.mockImplementation((_, options) => {
    options.callback("word")
    return "widget"
  })
  const again = personToken("site", vi.fn())
  expect(scripts).toHaveLength(2)
  expect(scripts[1].src).not.toBe(scripts[0].src)
  vi.stubGlobal("window", { turnstile: { render, remove } })
  scripts[0].onload()
  await expect(again).resolves.toBe("word")
  await expect(personToken("site", vi.fn())).resolves.toBe("word")
  expect(scripts).toHaveLength(2)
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
