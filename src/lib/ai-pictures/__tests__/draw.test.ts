import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_MEDUSA_URL: "http://backend", NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_test" } }))
const fetchMock = vi.fn()
const kept = new Map<string, string>()

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  kept.clear()
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
  const localStorage = {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  }
  vi.stubGlobal("window", { localStorage })
  vi.spyOn(console, "error").mockImplementation(() => undefined)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const job = (status: string, over = {}) => Response.json({ job: { id: "aipic_1", status, pictures: 0, message: null, ...over } })
const picture = () => new Response(new Blob(["png"], { type: "image/png" }))
const posts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === "POST").map(([, init]) => JSON.parse(init.body))
const load = async () => {
  const { drawPictures, findPictures } = await import("../draw")
  const { useAiPictures } = await import("@/lib/store/ai-pictures.store")
  useAiPictures.setState({ prompt: "mèo phi hành gia" })
  return { drawPictures, findPictures, state: useAiPictures.getState }
}
const settle = async (work: Promise<boolean>) => {
  await vi.runAllTimersAsync()
  return work
}

describe("drawPictures", () => {
  it("waits for the job and brings its pictures", async () => {
    const { drawPictures, state } = await load()
    fetchMock.mockResolvedValueOnce(job("running")).mockResolvedValueOnce(job("running"))
      .mockResolvedValueOnce(job("done", { pictures: 2 })).mockImplementation(async () => picture())
    expect(await settle(drawPictures("dark"))).toBe(true)
    expect(state()).toMatchObject({ phase: "done", drawnFrom: "mèo phi hành gia" })
    expect(state().pictures).toHaveLength(2)
    expect(posts()).toEqual([expect.objectContaining({ cloth: "dark", prompt: "mèo phi hành gia" })])
  })

  it("sends one request for two quick clicks", async () => {
    const { drawPictures } = await load()
    fetchMock.mockResolvedValueOnce(job("failed", { message: "x" }))
    await settle(Promise.all([drawPictures("light"), drawPictures("light")]).then(() => true))
    expect(posts()).toHaveLength(1)
  })

  it("uses the same key again when the answer got lost, and a new one after an answer", async () => {
    const { drawPictures, state } = await load()
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(job("failed", { message: "Hãy thử lại." }))
      .mockResolvedValueOnce(job("failed", { message: "Hãy thử lại." }))
    await settle(drawPictures("light"))
    expect(state().message).toMatch(/kiểm tra mạng/)
    await settle(drawPictures("light"))
    await settle(drawPictures("light"))
    const [a, b, c] = posts().map((p) => p.request_key)
    expect(b).toBe(a)
    expect(c).not.toBe(b)
    expect(new Set(posts().map((p) => p.visitor)).size).toBe(1)
  })

  it.each([503, 403])("keeps the key of a lost answer when the server refuses with %i before looking it up", async (status) => {
    const { drawPictures } = await load()
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(Response.json({ message: "Đang tắt." }, { status }))
      .mockResolvedValueOnce(job("failed", { message: "Hãy thử lại." }))
    for (let i = 0; i < 3; i++) await settle(drawPictures("light"))
    const [a, b, c] = posts().map((p) => p.request_key)
    expect([b, c]).toEqual([a, a])
  })

  it("sends a word of the bot check along, and nothing at all without one", async () => {
    const personToken = vi.fn().mockRejectedValueOnce(new Error("Chưa kiểm tra được.")).mockResolvedValueOnce("tok")
    vi.doMock("../person", () => ({ personToken }))
    const { drawPictures, state } = await load()
    const { useAiPictures } = await import("@/lib/store/ai-pictures.store")
    useAiPictures.setState({ offer: { perRequest: 2, botCheck: "0xSITE" } })
    fetchMock.mockResolvedValueOnce(job("failed", { message: "x" }))
    await settle(drawPictures("light"))
    expect(state()).toMatchObject({ phase: "failed", message: "Chưa kiểm tra được." })
    expect(fetchMock).not.toHaveBeenCalled()
    await settle(drawPictures("light"))
    expect(posts()).toEqual([expect.objectContaining({ bot_token: "tok" })])
    vi.doUnmock("../person")
  })

  it("shows the server's words when a limit is reached", async () => {
    const { drawPictures, state } = await load()
    fetchMock.mockResolvedValueOnce(Response.json({ message: "Bạn đã dùng hết lượt." }, { status: 429 }))
    expect(await settle(drawPictures("light"))).toBe(false)
    expect(state()).toMatchObject({ phase: "failed", message: "Bạn đã dùng hết lượt.", lost: false })
  })

  it("has its own words for a code, of a refusal as of a drawing that failed", async () => {
    const { drawPictures, state } = await load()
    fetchMock.mockResolvedValueOnce(Response.json({ code: "ai_brand", message: "x", values: { brand: "Nike" } }, { status: 400 }))
    await settle(drawPictures("light"))
    expect(state().message).toContain("“Nike”")
    fetchMock.mockResolvedValueOnce(job("failed", { code: "ai_timeout", message: "x" }))
    await settle(drawPictures("light"))
    expect(state().message).toMatch(/lâu quá/)
  })

  it("asks with the same key again after a fault that is no answer to the request, with a code or without", async () => {
    const { drawPictures } = await load()
    fetchMock.mockResolvedValueOnce(Response.json({ code: "ai_failed", message: "x" }, { status: 502 }))
    await settle(drawPictures("light"))
    fetchMock.mockResolvedValueOnce(job("failed", { message: "x" }))
    await settle(drawPictures("light"))
    const [first, second] = posts()
    expect(second.request_key).toBe(first.request_key)
  })

  it("keeps waiting through a line that breaks off for a moment", async () => {
    const { drawPictures } = await load()
    fetchMock.mockResolvedValueOnce(job("running")).mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(job("done", { pictures: 1 })).mockImplementation(async () => picture())
    expect(await settle(drawPictures("light"))).toBe(true)
  })

  it("finds pictures again that could not be downloaded, without drawing new ones", async () => {
    const { drawPictures, findPictures, state } = await load()
    fetchMock.mockResolvedValueOnce(job("done", { pictures: 1 })).mockRejectedValueOnce(new TypeError("Failed to fetch"))
    await settle(drawPictures("light"))
    expect(state()).toMatchObject({ phase: "failed", lost: true })
    fetchMock.mockResolvedValueOnce(job("done", { pictures: 1 })).mockImplementation(async () => picture())
    expect(await settle(findPictures())).toBe(true)
    expect(posts()).toHaveLength(1)
  })
})

describe("what must not be lost", () => {
  const first = async () => {
    const loaded = await load()
    fetchMock.mockResolvedValueOnce(job("done", { pictures: 2 })).mockImplementationOnce(async () => picture()).mockImplementationOnce(async () => picture())
    await settle(loaded.drawPictures("light"))
    return loaded
  }
  const last = () => JSON.parse(kept.get("tshirt.ai-pictures.v1") ?? "null")

  it("keeps finished pictures when the next request is refused or cannot be sent", async () => {
    const { drawPictures, state } = await first()
    const before = state().pictures
    fetchMock.mockResolvedValueOnce(Response.json({ message: "Hết lượt." }, { status: 429 })).mockRejectedValueOnce(new TypeError("Failed to fetch"))
    for (let i = 0; i < 2; i++) {
      await settle(drawPictures("light"))
      expect(state()).toMatchObject({ phase: "failed", pictures: before, drawnFrom: "mèo phi hành gia" })
    }
    expect(last().id).toBe("aipic_1")
  })

  it("keeps them, also for a reload, when the next drawing fails", async () => {
    const { drawPictures, state } = await first()
    fetchMock.mockResolvedValueOnce(job("failed", { id: "aipic_2", message: "Hãy thử lại." }))
    await settle(drawPictures("light"))
    expect(state().pictures).toHaveLength(2)
    expect(last().id).toBe("aipic_1")
  })

  it("lets go of them once new ones are there", async () => {
    const { drawPictures, state } = await first()
    const revoke = vi.spyOn(URL, "revokeObjectURL")
    fetchMock.mockResolvedValueOnce(job("done", { id: "aipic_2", pictures: 1 })).mockImplementation(async () => picture())
    await settle(drawPictures("light"))
    expect(state().pictures).toHaveLength(1)
    expect(revoke).toHaveBeenCalledTimes(2)
  })

  it("remembers pictures whose download was only put off", async () => {
    const { drawPictures, state } = await load()
    fetchMock.mockResolvedValueOnce(job("done", { pictures: 1 })).mockResolvedValueOnce(Response.json({ message: "Thử lại sau." }, { status: 429 }))
    await settle(drawPictures("light"))
    expect(state().lost).toBe(true)
    expect(last().id).toBe("aipic_1")
  })

  it("finds the earlier pictures when a job is found to have failed after a reload", async () => {
    await first()
    vi.resetModules()
    kept.set("tshirt.ai-pictures.v1", JSON.stringify({ id: "aipic_2", prompt: "chó", at: Date.now(), before: last() }))
    const { findPictures, state } = await load()
    fetchMock.mockResolvedValueOnce(job("failed", { id: "aipic_2", message: "Hãy thử lại." }))
    await settle(findPictures())
    expect(last().id).toBe("aipic_1")
    expect(state()).toMatchObject({ phase: "failed", lost: true })
    fetchMock.mockResolvedValueOnce(job("done", { pictures: 1 })).mockImplementation(async () => picture())
    expect(await settle(findPictures())).toBe(true)
  })

  it("remembers the request before each new one, one level deep", async () => {
    const { drawPictures } = await first()
    for (const id of ["aipic_2", "aipic_3"]) {
      fetchMock.mockResolvedValueOnce(job("done", { id, pictures: 1 })).mockImplementationOnce(async () => picture())
      await settle(drawPictures("light"))
    }
    expect(last()).toMatchObject({ id: "aipic_3", before: { id: "aipic_2" } })
    expect(last().before).not.toHaveProperty("before")
  })

  it("leaves a newer request of another tab alone", async () => {
    const { drawPictures } = await first()
    fetchMock.mockResolvedValueOnce(job("running", { id: "aipic_2" })).mockImplementationOnce(async () => {
      kept.set("tshirt.ai-pictures.v1", JSON.stringify({ id: "other-tab", prompt: "x", at: Date.now() }))
      return job("failed", { id: "aipic_2", message: "x" })
    })
    await settle(drawPictures("light"))
    expect(last().id).toBe("other-tab")
  })

  it("keeps the key of an unanswered request when another one is refused", async () => {
    const { drawPictures, state } = await load()
    const { useAiPictures } = await import("@/lib/store/ai-pictures.store")
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"))
    await settle(drawPictures("light"))
    useAiPictures.setState({ prompt: "con chó" })
    fetchMock.mockResolvedValueOnce(Response.json({ message: "Ảnh trước vẫn đang được vẽ." }, { status: 429 }))
    await settle(drawPictures("light"))
    useAiPictures.setState({ prompt: "mèo phi hành gia" })
    fetchMock.mockResolvedValueOnce(job("failed", { message: "x" }))
    await settle(drawPictures("light"))
    const [a, b, c] = posts().map((p) => p.request_key)
    expect(c).toBe(a)
    expect(b).not.toBe(a)
    expect(state().phase).toBe("failed")
  })

  it("uses the same key after a reload when the answer never came", async () => {
    const one = await load()
    // The page is closed while the request is on its way
    fetchMock.mockImplementationOnce(() => new Promise(() => undefined))
    void one.drawPictures("light")
    vi.resetModules()
    const two = await load()
    expect(await two.findPictures()).toBe(false)
    expect(two.state()).toMatchObject({ phase: "failed", message: expect.stringContaining("bị ngắt") })
    fetchMock.mockResolvedValueOnce(job("failed", { message: "x" }))
    await settle(two.drawPictures("light"))
    expect(posts()).toHaveLength(2)
    expect(posts()[1].request_key).toBe(posts()[0].request_key)
    expect(kept.has("tshirt.ai-pictures.sent.v1")).toBe(false)
  })
})

describe("findPictures", () => {
  it("does nothing without an earlier request", async () => {
    const { findPictures, state } = await load()
    expect(await findPictures()).toBe(false)
    expect(state().phase).toBe("idle")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("starts afresh when the server has cleared them", async () => {
    const { findPictures, state } = await load()
    kept.set("tshirt.ai-pictures.v1", JSON.stringify({ id: "old", prompt: "chó", at: Date.now() }))
    fetchMock.mockResolvedValueOnce(Response.json({ message: "Không còn" }, { status: 404 }))
    await findPictures()
    expect(state()).toMatchObject({ phase: "idle", message: null })
    expect(kept.has("tshirt.ai-pictures.v1")).toBe(false)
  })
})

describe("offeredPictures", () => {
  const ask = async () => (await import("../offer")).offeredPictures()
  it("is null when off, away or answering nonsense", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ offered: false, per_request: 2 })).mockRejectedValueOnce(new TypeError("x"))
      .mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(Response.json({ offered: true, per_request: 3 }))
    expect([await ask(), await ask(), await ask(), await ask()]).toEqual([null, null, null, { perRequest: 3, botCheck: null }])
  })
})
