import { beforeEach, describe, expect, it, vi } from "vitest"

const sdk = vi.hoisted(() => ({
  cart: { update: vi.fn(), addShippingMethod: vi.fn(), retrieve: vi.fn() },
  fulfillment: { listCartOptions: vi.fn() },
  payment: { initiatePaymentSession: vi.fn() },
}))
vi.mock("@/lib/medusa", () => ({ medusa: { store: sdk } }))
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
import { recallLookup } from "@/lib/orders/api"
import { t } from "@/lib/texts"
import { recallOrder, rememberOrder } from "../remembered"
import {
  afterOrderPath,
  findPlacedOrder,
  placeOrder,
  summarizeOrder,
  toShippingAddress,
  type CompletedOrder,
} from "../api"
import { listShippingChoices } from "../shipping"

const form = {
  fullName: " Nguyễn Văn A ",
  phone: "0912345678",
  email: " a@example.com ",
  provinceCode: "1",
  wardCode: "4",
  addressLine: " 12 Phố Huế ",
}

const COD = { id: "cod" as const, provider_id: "pp_system_default", percent: null }
const OPEN = { id: "cart_1", total: 423000 }
const CASH = { payment: "cod" as const, transferFirst: 0 }
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
/** POST /store/carts/:id/complete, and the other route the store asks by itself: where the transfer of an order stands */
const complete = vi.fn()
const transfer = vi.fn()
vi.stubGlobal("fetch", (url: string) => (url.endsWith("/store/carts/cart_1/complete") ? complete() : transfer(url)))

const order: CompletedOrder = {
  id: "order_1",
  display_id: 7,
  email: "a@example.com",
  currency_code: "vnd",
  item_subtotal: 398000,
  shipping_total: 25000,
  total: 423000,
  shipping_address: { first_name: "Nguyễn Văn A", last_name: "", phone: "0912345678", address_1: "12 Phố Huế", address_2: "Phường Ba Đình", city: "Thành phố Hà Nội" },
  items: [{ id: "li_1", title: "Tee", quantity: 2, unit_price: 199000, thumbnail: null }],
}

beforeEach(() => {
  store.clear()
  sdk.cart.update.mockReset().mockResolvedValue({})
  sdk.cart.addShippingMethod.mockReset().mockResolvedValue({})
  sdk.cart.retrieve.mockReset().mockResolvedValue({ cart: OPEN })
  complete.mockReset().mockImplementation(async () => reply({ type: "order", order }))
  transfer.mockReset().mockImplementation(async () => reply({}, 404))
  sdk.fulfillment.listCartOptions.mockReset()
  sdk.payment.initiatePaymentSession.mockReset().mockResolvedValue({})
})

describe("listShippingChoices", () => {
  it("lists options cheapest first without touching the cart", async () => {
    sdk.fulfillment.listCartOptions.mockResolvedValue({
      shipping_options: [
        { id: "so_far", name: "Liên tỉnh", amount: 35000, type: { description: "3-5 ngày" } },
        { id: "so_near", name: "Nội thành", calculated_price: { calculated_amount: 25000 } },
      ],
    })
    const choices = await listShippingChoices("cart_1")

    expect(sdk.fulfillment.listCartOptions).toHaveBeenCalledWith({ cart_id: "cart_1" })
    expect(sdk.cart.update).not.toHaveBeenCalled()
    expect(choices.map((c) => [c.id, c.amount])).toEqual([["so_near", 25000], ["so_far", 35000]])
    expect(choices[1].description).toBe("3-5 ngày")
  })
})

describe("toShippingAddress", () => {
  it("trims, keeps the ward in address_2 and ships to Vietnam", () => {
    expect(toShippingAddress(form, "Thành phố Hà Nội", "Phường Ba Đình")).toEqual({
      first_name: "Nguyễn Văn A",
      last_name: "",
      phone: "0912345678",
      address_1: "12 Phố Huế",
      address_2: "Phường Ba Đình",
      city: "Thành phố Hà Nội",
      province: "Thành phố Hà Nội",
      country_code: "vn",
    })
  })
})

describe("placeOrder", () => {
  const input = { cartId: "cart_1", form, provinceName: "Thành phố Hà Nội", wardName: "Phường Ba Đình", shippingOptionId: "so_1", payment: COD, total: 423000 }

  it("runs the steps in order and returns the order", async () => {
    const placed = await placeOrder({ ...input, form: { ...form, note: "Giao buổi sáng" } })

    const calls = [
      sdk.cart.update,
      sdk.cart.addShippingMethod,
      sdk.payment.initiatePaymentSession,
      complete,
    ].map((f) => f.mock.invocationCallOrder[0])
    expect([...calls].sort((a, b) => a - b)).toEqual(calls)

    const update = sdk.cart.update.mock.calls[0]
    expect(update[1].email).toBe("a@example.com")
    expect(update[1].metadata).toEqual({ note: "Giao buổi sáng" })
    expect(sdk.cart.addShippingMethod).toHaveBeenCalledWith("cart_1", { option_id: "so_1" })
    expect(sdk.payment.initiatePaymentSession).toHaveBeenCalledWith(OPEN, { provider_id: "pp_system_default" })
    expect(placed).toMatchObject({ id: "order_1", displayId: 7, total: 423000, shippingTotal: 25000 })
  })

  it("starts the session with the provider of the way to pay, and sends no amount along", async () => {
    const placed = await placeOrder({ ...input, payment: { id: "deposit", provider_id: "pp_sepay_deposit", percent: 50 } })
    expect(sdk.payment.initiatePaymentSession).toHaveBeenCalledWith(OPEN, { provider_id: "pp_sepay_deposit" })
    expect(placed).toMatchObject({ payment: "deposit", transferFirst: 212000 })
  })

  it("tells the server which deposit the customer was shown", async () => {
    await placeOrder({ ...input, form: { ...form, note: "Gọi trước" }, payment: { id: "deposit", provider_id: "pp_sepay_deposit", percent: 30 } })
    expect(sdk.cart.update.mock.calls[0][1].metadata).toEqual({ note: "Gọi trước", deposit_percent: 30 })
  })

  it("shows the order that exists when its answer had got lost, paid the way it was placed", async () => {
    sdk.cart.update.mockRejectedValue(new Error("Cart cart_1 is already completed."))
    sdk.cart.retrieve.mockResolvedValue({ cart: { id: "cart_1", completed_at: "2026-12-31" } })
    transfer.mockResolvedValue(reply({ payment: { plan: "deposit", due: 212000 } }))
    expect(await placeOrder(input)).toMatchObject({ id: "order_1", payment: "deposit", transferFirst: 212000 })
    expect(sdk.payment.initiatePaymentSession).not.toHaveBeenCalled()
  })

  it("does so at once when only the last answer was lost", async () => {
    complete.mockRejectedValueOnce(new TypeError("Failed to fetch"))
    sdk.cart.retrieve.mockResolvedValueOnce({ cart: OPEN }).mockResolvedValue({ cart: { id: "cart_1", completed_at: "2026-12-31" } })
    expect(await placeOrder(input)).toMatchObject({ id: "order_1", payment: "cod", transferFirst: 0 })
  })

  it("keeps the first reason when the network is gone altogether", async () => {
    const gone = new TypeError("Failed to fetch")
    sdk.cart.update.mockRejectedValue(gone)
    sdk.cart.retrieve.mockRejectedValue(new Error("another"))
    await expect(placeOrder(input)).rejects.toBe(gone)
  })

  it("does not order for another total than the customer saw", async () => {
    sdk.cart.retrieve.mockResolvedValue({ cart: { ...OPEN, total: 480000 } })
    await expect(placeOrder(input)).rejects.toThrow(/480\.000/)
    expect(complete).not.toHaveBeenCalled()
  })

  it("asks for no payment when everything was taken off", async () => {
    sdk.cart.retrieve.mockResolvedValue({ cart: { ...OPEN, total: 0 } })
    complete.mockResolvedValue(reply({ type: "order", order: { ...order, total: 0 } }))
    const placed = await placeOrder({ ...input, total: 0, payment: { id: "deposit", provider_id: "pp_sepay_deposit", percent: 50 } })
    expect(sdk.payment.initiatePaymentSession).not.toHaveBeenCalled()
    expect(placed).toMatchObject({ total: 0, payment: "cod", transferFirst: 0 })
  })

  it("says in Vietnamese that a code ran out at the last moment", async () => {
    complete.mockResolvedValue(reply({ type: "not_allowed", message: "Promotion usage exceeds the limit." }, 400))
    await expect(placeOrder(input)).rejects.toThrow(/hết lượt/)
  })

  it("does not send an empty note", async () => {
    await placeOrder(input)
    expect(sdk.cart.update.mock.calls[0][1]).not.toHaveProperty("metadata")
  })

  it("stops before completing when a step fails", async () => {
    sdk.cart.addShippingMethod.mockRejectedValue(new Error("no shipping"))
    await expect(placeOrder(input)).rejects.toThrow("no shipping")
    expect(complete).not.toHaveBeenCalled()
  })

  it("keeps the code of a refusal, whether it comes with an error or with an open cart", async () => {
    const shown = () => placeOrder(input).catch((e: unknown) => friendlyError(e, "fallback"))
    complete.mockResolvedValue(reply({ type: "not_allowed", code: "deposit_changed", message: "x", values: { percent: 40 } }, 400))
    expect(await shown()).toMatch(/40%/)
    complete.mockResolvedValue(reply({ type: "cart", error: { message: "Not enough", code: "insufficient_inventory" } }))
    expect(await shown()).toBe(t("fault.stock"))
  })
})

describe("after the order", () => {
  it("finds nothing for a cart that is still open", async () => {
    expect(await findPlacedOrder("cart_1")).toBeNull()
    expect(complete).not.toHaveBeenCalled()
  })

  it("goes to the transfer only when there is something to transfer", () => {
    expect(afterOrderPath({ id: "order_1", transferFirst: 1000 })).toBe("/orders/order_1/payment")
    expect(afterOrderPath({ id: "order_1", transferFirst: 0 })).toBe("/checkout/success?orderId=order_1")
  })
})

describe("summarizeOrder", () => {
  it("falls back to the form's ward and province when the order has no address", () => {
    const s = summarizeOrder({ ...order, shipping_address: null }, "Phường X", "Tỉnh Y", CASH)
    expect(s.address).toBeNull()
    const t = summarizeOrder({ ...order, shipping_address: { first_name: "A", address_1: "1 Phố" } }, "Phường X", "Tỉnh Y", CASH)
    expect(t.address).toMatchObject({ ward: "Phường X", province: "Tỉnh Y" })
  })
})

describe("remembered order", () => {
  it("is only recalled for the same order id", () => {
    rememberOrder(summarizeOrder(order, "", "", CASH))
    expect(recallOrder("order_1")?.total).toBe(423000)
    expect(recallOrder("order_2")).toBeNull()
  })

  it("lets the customer open order tracking without typing the email again", () => {
    rememberOrder(summarizeOrder(order, "", "", CASH))
    expect(recallLookup("order_1")).toBe("a@example.com")
  })
})
