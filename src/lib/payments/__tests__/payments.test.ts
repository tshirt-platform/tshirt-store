import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/env", () => ({
  env: { NEXT_PUBLIC_MEDUSA_URL: "http://api.test", NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_test" },
}))
const fetchMock = vi.fn()
vi.stubGlobal("fetch", fetchMock)

import { nextCheck } from "@/hooks/useTransferPayment"
import { depositOf, splitTotal } from "../amounts"
import { fetchTransferPayment, listPaymentOptions, paymentPath } from "../api"

const answer = (status: number, body: unknown) => fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }))
beforeEach(() => fetchMock.mockReset())

describe("amounts shown at checkout", () => {
  // The same table as in tshirt-backend, tests/unit/lib/transfer/money.unit.spec.ts
  it.each([[224000, 50, 112000], [199000, 50, 100000], [225000, 50, 113000], [333000, 30, 100000], [1000, 10, 1000], [500, 50, 500]])(
    "a deposit of %d at %d%% is %d", (total, percent, expected) => expect(depositOf(total, percent)).toBe(expected)
  )

  it("always add up to the order", () => {
    const option = (id: "cod" | "deposit" | "full") => ({ id, provider_id: "", percent: 30 })
    expect(splitTotal(option("cod"), 224500)).toEqual({ now: 0, later: 224500 })
    expect(splitTotal(option("full"), 224500)).toEqual({ now: 224500, later: 0 })
    expect(splitTotal(option("deposit"), 224500)).toEqual({ now: 67000, later: 157500 })
    // A discount may leave half a dong
    expect(splitTotal(option("full"), 158363.5)).toEqual({ now: 158364, later: 0 })
  })
})

describe("the payment routes", () => {
  it("leaves out ways to pay this store does not know", async () => {
    answer(200, { payment_options: [{ id: "cod", provider_id: "pp_system_default", percent: null }, { id: "card", provider_id: "x" }] })
    expect((await listPaymentOptions()).map((o) => o.id)).toEqual(["cod"])
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "x-publishable-api-key": "pk_test" })
  })

  it("tells an unknown order from a server that does not answer", async () => {
    answer(404, { message: "Không tìm thấy" })
    expect(await fetchTransferPayment("order_1")).toBeNull()
    answer(429, { message: "Chờ một chút" })
    await expect(fetchTransferPayment("order_1")).rejects.toThrow("Chờ một chút")
  })

  it("keeps an odd order id inside the path", () => expect(paymentPath("a/b")).toBe("/orders/a%2Fb/payment"))
})

it("asks every few seconds at first and seldom after a quarter of an hour", () => {
  expect(nextCheck(0)).toBe(4000)
  expect(nextCheck(16 * 60_000)).toBeGreaterThan(nextCheck(0))
})
