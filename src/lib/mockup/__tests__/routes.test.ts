import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { mockup } from "./fixture"

vi.mock("@/lib/env", () => ({ env: { RENDER_SERVICE_URL: "http://render.internal:8001", RENDER_API_KEY: "secret" } }))
const fetchMock = vi.fn()
beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

const [A, B, C] = ["aaaaaaaaaaaa", "bbbbbbbbbbbb", "cccccccccccc"]

describe("GET /api/mockups", () => {
  const list = async (query: string) => {
    const { GET } = await import("@/app/api/mockups/route")
    return GET(new Request(`http://localhost/api/mockups${query}`))
  }

  it("returns the approved ones in the order asked for, without internal fields", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        { ...mockup({ id: A }), checked: true, hints: { collar: [1, 2] } },
        { ...mockup({ id: B }), checked: false },
        { ...mockup({ id: C }), checked: true },
      ])
    )
    const res = await list(`?ids=${C},${B},${A}`)
    const { mockups } = (await res.json()) as { mockups: Record<string, unknown>[] }
    expect(mockups.map((m) => m.id)).toEqual([C, A])
    expect(mockups[1]).not.toHaveProperty("hints")
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "X-Api-Key": "secret" })
  })

  it("skips a mockup it cannot read instead of losing them all", async () => {
    fetchMock.mockResolvedValue(Response.json([{ id: A, checked: true }, { ...mockup({ id: B }), checked: true }]))
    const { mockups } = (await (await list(`?ids=${A},${B}`)).json()) as { mockups: { id: string }[] }
    expect(mockups.map((m) => m.id)).toEqual([B])
  })

  it.each(["", "?ids=", "?ids=../x", `?ids=${A},nope`])("rejects %j", async (query) => {
    expect((await list(query)).status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("reports an unreachable renderer as 502", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"))
    expect((await list(`?ids=${A}`)).status).toBe(502)
  })
})

describe("GET /api/mockups/[id]/[file]", () => {
  const layer = async (id: string, file: string, query = "") => {
    const { GET } = await import("@/app/api/mockups/[id]/[file]/route")
    return GET(new Request(`http://localhost/api/mockups/${id}/${file}${query}`), { params: Promise.resolve({ id, file }) })
  }

  it("keeps a versioned layer for good and an unversioned one not at all", async () => {
    fetchMock.mockImplementation(async () => new Response(new Uint8Array([1])))
    expect((await layer(A, "cloth", "?v=3")).headers.get("Cache-Control")).toContain("immutable")
    expect((await layer(A, "cloth")).headers.get("Cache-Control")).toBe("no-store")
  })

  it.each([[A, "photo"], ["../../etc", "cloth"], [A, "../meta"]])("does not serve %s/%s", async (id, file) => {
    expect((await layer(id, file)).status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
