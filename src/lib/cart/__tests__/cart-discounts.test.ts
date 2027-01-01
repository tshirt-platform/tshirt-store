import { beforeEach, describe, expect, it, vi } from "vitest"

const sdk = {
  region: { list: vi.fn() },
  cart: {
    create: vi.fn(),
    retrieve: vi.fn(),
    createLineItem: vi.fn(),
    updateLineItem: vi.fn(),
    deleteLineItem: vi.fn(),
    update: vi.fn(),
    addShippingMethod: vi.fn(),
  },
}
// Lines are sent without the SDK, which drops the code of a refusal. Here they end up in the same place
vi.mock("@/lib/backend", async (original) => ({
  askStore: async (path: string, ask: { body: object }) => {
    const [, cartId, lineId] = /^\/carts\/([^/]+)\/line-items(?:\/([^?]+))?/.exec(path) ?? []
    if (!cartId) return (await original<typeof import("@/lib/backend")>()).askStore(path, ask)
    const { body } = ask
    return lineId ? sdk.cart.updateLineItem(cartId, lineId, body, {}) : sdk.cart.createLineItem(cartId, body, {})
  },
}))
vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_MEDUSA_URL: "http://api.test", NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_test" } }))
vi.mock("@/lib/medusa", () => ({ medusa: { store: sdk } }))

const storage = new Map<string, string>()
vi.stubGlobal("window", {
  localStorage: {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k),
  },
})

const line = (id: string, quantity = 1) => ({ id, title: "Tee", quantity, unit_price: 100 })
const cartOf = (id: string, items: ReturnType<typeof line>[] = []) => ({ id, currency_code: "vnd", items })

async function fresh() {
  vi.resetModules()
  const mod = await import("../cart.store")
  return mod
}

beforeEach(() => {
  storage.clear()
  Object.values(sdk.cart).forEach((f) => f.mockReset())
  sdk.region.list.mockReset().mockResolvedValue({ regions: [{ id: "reg_1" }] })
})

describe("discounts", () => {
  const fetchMock = vi.fn()
  vi.stubGlobal("fetch", fetchMock)
  const withCode = (code: string | null, total: number) =>
    ({ ...cartOf("cart_1", [line("l1", 6)]), total, promotions: [{ code: "GIAM-TU-5-AO", is_automatic: true }, ...(code ? [{ code, is_automatic: false }] : [])] })
  async function open(stored: object, refreshed: object) {
    fetchMock.mockReset().mockResolvedValue(new Response("{}"))
    storage.set("tshirt_cart_id", "cart_1")
    sdk.cart.retrieve.mockResolvedValue({ cart: stored })
    sdk.cart.update.mockResolvedValue({ cart: refreshed })
    const { useCartStore } = await fresh()
    await useCartStore.getState().hydrate()
    return useCartStore
  }

  it("has them worked out again when the cart is opened, and says which code is gone", async () => {
    const store = await open(withCode("SALE10", 540), withCode(null, 600))
    expect(sdk.cart.update).toHaveBeenCalledWith("cart_1", {}, expect.anything())
    expect(store.getState()).toMatchObject({ cart: { total: 600 }, droppedCode: "SALE10", pending: 0 })
  })

  it("keeps the cart as it is when a code is refused, with the server's reason", async () => {
    const store = await open(withCode(null, 600), withCode(null, 600))
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ message: "Mã này đã hết hạn." }), { status: 400 }))
    await expect(store.getState().applyCode("CU")).rejects.toThrow("Mã này đã hết hạn.")
    expect(store.getState()).toMatchObject({ cart: { total: 600 }, pending: 0, busyLineId: null })
  })

  it("does not call a code the customer took off themselves dropped", async () => {
    const store = await open(withCode("SALE10", 540), withCode("SALE10", 540))
    sdk.cart.retrieve.mockResolvedValue({ cart: withCode(null, 600) })
    await store.getState().removeCode()
    expect(store.getState()).toMatchObject({ cart: { total: 600 }, droppedCode: null })
  })

  it("sends changes one after the other, so that the last answer is the last state", async () => {
    const store = await open(withCode(null, 600), withCode(null, 600))
    const order: string[] = []
    sdk.cart.addShippingMethod.mockImplementation(async () => {
      order.push("delivery asked")
      await new Promise((r) => setTimeout(r, 20))
      order.push("delivery answered")
      return { cart: withCode(null, 700) }
    })
    sdk.cart.updateLineItem.mockImplementation(async () => {
      order.push("quantity asked")
      return { cart: withCode(null, 900) }
    })
    await Promise.all([store.getState().setDelivery("so_1"), store.getState().setQuantity("l1", 8)])
    expect(order).toEqual(["delivery asked", "delivery answered", "quantity asked"])
    expect(store.getState()).toMatchObject({ cart: { total: 900 }, pending: 0 })
  })
})
