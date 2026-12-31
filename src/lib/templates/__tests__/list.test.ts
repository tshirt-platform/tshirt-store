import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_MEDUSA_URL: "http://backend.internal:9000", NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_test" } }))
const fetchMock = vi.fn()
beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
  vi.spyOn(console, "error").mockImplementation(() => undefined)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const line = { text: "12A", font: "Áp phích", color: "ink", width: 400, y: 300 }
const text = { id: "team", name: "Áo đội", kind: "text", cloth: "Đỏ", lines: [line], picture: null, thumb_version: "team-thumb" }
const picture = { id: "t4", name: "Gấu", kind: "picture", cloth: "Kem", lines: null, picture: { width: 9, height: 9, version: "aaaa" }, thumb_version: "bbbb" }
const answer = (...design_templates: unknown[]) => Response.json({ design_templates })
const load = async () => (await import("../list")).templatesFor

describe("templatesFor", () => {
  it("asks for one product's templates and serves pictures from this site", async () => {
    fetchMock.mockResolvedValue(answer(text, picture))
    const list = await (await load())("prod_1")
    expect(fetchMock.mock.calls[0][0]).toBe("http://backend.internal:9000/store/design-templates?product_id=prod_1")
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "x-publishable-api-key": "pk_test" })
    expect(list).toEqual([
      { id: "team", name: "Áo đội", kind: "text", cloth: "Đỏ", lines: [line] },
      { id: "t4", name: "Gấu", kind: "picture", cloth: "Kem", src: "/api/design-templates/t4/picture?v=aaaa", thumb: "/api/design-templates/t4/thumb?v=bbbb" },
    ])
  })

  it("leaves out one it cannot draw and keeps the others", async () => {
    fetchMock.mockResolvedValue(answer({ ...text, id: "bad", lines: [{ ...line, color: "red" }] }, { ...text, id: "video", kind: "video" }, text))
    expect((await (await load())()).map((t) => t.id)).toEqual(["team"])
  })

  it("asks again after half a minute, so a change shows within one", async () => {
    const templatesFor = await load()
    fetchMock.mockImplementation(async () => answer(text))
    await templatesFor()
    await templatesFor()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(30_001)
    fetchMock.mockImplementation(async () => answer())
    expect(await templatesFor()).toEqual([])
  })

  it("keeps the last list for a while when the backend is away, then has none", async () => {
    const templatesFor = await load()
    fetchMock.mockResolvedValueOnce(answer(text)).mockRejectedValue(new TypeError("fetch failed"))
    await templatesFor()
    vi.advanceTimersByTime(60_000)
    expect(await templatesFor()).toHaveLength(1)
    vi.advanceTimersByTime(10 * 60_000)
    expect(await templatesFor()).toEqual([])
  })

  it("has none when the backend was never there or answers nonsense", async () => {
    const templatesFor = await load()
    fetchMock.mockResolvedValueOnce(new Response("oops", { status: 500 })).mockResolvedValueOnce(Response.json({ hello: 1 }))
    expect(await templatesFor("a")).toEqual([])
    expect(await templatesFor("b")).toEqual([])
  })
})

describe("offeredTemplates", () => {
  it("tells a shop without templates from a backend that did not answer", async () => {
    const { offeredTemplates } = await import("../list")
    fetchMock.mockImplementationOnce(async () => answer()).mockRejectedValueOnce(new TypeError("fetch failed"))
    expect(await offeredTemplates("a")).toEqual({ templates: [], current: true })
    expect(await offeredTemplates("b")).toEqual({ templates: [], current: false })
    // An older list may miss a template that is there by now
    vi.advanceTimersByTime(60_000)
    fetchMock.mockImplementationOnce(async () => answer(text)).mockRejectedValue(new TypeError("fetch failed"))
    await offeredTemplates("c")
    vi.advanceTimersByTime(60_000)
    expect(await offeredTemplates("c")).toMatchObject({ templates: [{ id: "team" }], current: false })
  })
})

describe("GET /api/design-templates/:id/:file", () => {
  const ask = async (id: string, file: string, query = "?v=aaaa") => {
    const { GET } = await import("@/app/api/design-templates/[id]/[file]/route")
    return GET(new Request(`http://localhost/x${query}`), { params: Promise.resolve({ id, file }) })
  }

  it("passes the picture on with the backend's own caching", async () => {
    fetchMock.mockResolvedValue(new Response("png", { headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" } }))
    const res = await ask("t4", "picture")
    expect(fetchMock.mock.calls[0][0]).toBe("http://backend.internal:9000/store/design-templates/t4/picture?v=aaaa")
    expect(res.headers.get("cache-control")).toContain("immutable")
    expect(res.headers.get("x-content-type-options")).toBe("nosniff")
  })

  it("waits ten seconds for an answer, but as long as it takes for the picture itself", async () => {
    let signal: AbortSignal | undefined
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      signal = init.signal ?? undefined
      return new Response("png", { headers: { "content-type": "image/png" } })
    })
    await ask("t4", "picture")
    vi.advanceTimersByTime(120_000)
    expect(signal?.aborted).toBe(false)

    fetchMock.mockImplementation((_url: string, init: RequestInit) => new Promise((_, fail) => init.signal?.addEventListener("abort", () => fail(new Error("aborted")))))
    const silent = ask("t4", "picture")
    await vi.advanceTimersByTimeAsync(10_001)
    expect((await silent).status).toBe(502)
  })

  it("never asks for other addresses, and passes on nothing but pictures", async () => {
    expect((await ask("../products", "picture")).status).toBe(404)
    expect((await ask("t4", "lines")).status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
    fetchMock.mockResolvedValue(new Response("<script>", { headers: { "content-type": "text/html" } }))
    expect((await ask("t4", "picture")).status).toBe(502)
    fetchMock.mockResolvedValue(new Response("", { status: 404 }))
    expect((await ask("t4", "picture")).status).toBe(404)
  })
})
