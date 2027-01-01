import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/env", () => ({
  env: { NEXT_PUBLIC_MEDUSA_URL: "http://api.test", NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_test" },
}))

const store = new Map<string, string>()
vi.stubGlobal("window", {
  sessionStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  },
})

import { friendlyError } from "@/lib/errors"
import { setOverrides } from "@/lib/texts/overrides"
import { lookupOrder, orderLabel, orderRef, recallLookup, rememberLookup } from "../api"

const fetchMock = vi.fn()
beforeEach(() => {
  store.clear()
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

describe("lookupOrder", () => {
  it("posts the trimmed number and email with the publishable key", async () => {
    fetchMock.mockResolvedValue(reply(200, { order: { id: "order_1", display_id: 2 } }))
    const order = await lookupOrder({ order: " #2 ", email: " a@b.co " })

    expect(order.id).toBe("order_1")
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("http://api.test/store/order-lookup")
    expect(init.headers["x-publishable-api-key"]).toBe("pk_test")
    expect(JSON.parse(init.body)).toEqual({ order: "2", email: "a@b.co" })
  })

  it("says what the shop wrote for a known refusal, and nothing of a broken server", async () => {
    const shown = () => lookupOrder({ order: "#9", email: "a@b.co" }).catch((e: unknown) => friendlyError(e, "fallback"))
    fetchMock.mockResolvedValueOnce(reply(404, { code: "order_not_found", message: "Câu của máy chủ" }))
    expect(await shown()).toMatch(/Không tìm thấy đơn hàng/)
    fetchMock.mockResolvedValueOnce(reply(404, { code: "something_new", message: "Câu của máy chủ" }))
    expect(await shown()).toBe("Câu của máy chủ")
    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 502 }))
    expect(await shown()).toBe("fallback")
    fetchMock.mockResolvedValueOnce(reply(500, { message: "Lỗi cơ sở dữ liệu" }))
    expect(await shown()).toBe("fallback")
  })
})

describe("remembered lookup", () => {
  it("returns the email only for the order it opened", () => {
    rememberLookup("order_1", "a@b.co")
    expect(recallLookup("order_1")).toBe("a@b.co")
    expect(recallLookup("order_2")).toBeNull()
  })
})

describe("orderLabel", () => {
  it("prefers the short number", () => {
    expect(orderLabel({ id: "order_1", display_id: 12 })).toBe("#12")
    expect(orderLabel({ id: "order_1", display_id: 0 })).toBe("order_1")
  })
})

describe("orderRef", () => {
  afterEach(() => setOverrides({}))

  it("reads the number with or without its sign, and leaves a full id alone", () => {
    expect(["#12", " 12 ", "order_1", "abc"].map(orderRef)).toEqual(["12", "12", "order_1", "abc"])
  })

  it("follows the way the shop writes its numbers", () => {
    setOverrides({ "order.number": "DH-{number}/AO" })
    expect(orderLabel({ id: "order_1", display_id: 12 })).toBe("DH-12/AO")
    expect(["DH-12/AO", "dh-12/ao", "12"].map(orderRef)).toEqual(["12", "12", "12"])
  })
})
