import { describe, expect, it } from "vitest"
import { cartTotals, typedCode } from "@/lib/cart/totals"
import { afterTier, nextTier, readTiers, tierFor, tierFrom } from "../tiers"
import { discountsOf, sumOf } from "../view"
import { discountName } from "../words"

const TIERS = readTiers({ tiers: [{ from: 10, percent: 10 }, { from: 5, percent: 5 }] })

describe("discounts by quantity", () => {
  it("finds the one that is reached and the next", () => {
    expect([4, 5, 9, 10, 50].map((n) => tierFor(TIERS, n)?.percent ?? 0)).toEqual([0, 5, 5, 10, 10])
    expect([1, 5, 10].map((n) => nextTier(TIERS, n)?.from ?? null)).toEqual([5, 10, null])
  })

  it("is named by what the cart is counted in, and a code by itself", () => {
    expect(discountName({ code: "GIAM-TU-5-AO", tier_from: 5, amount: 1 }, "áo")).toBe("Giảm theo số lượng (từ 5 áo)")
    expect(discountName({ code: "SALE10", tier_from: null, amount: 1 })).toBe("Mã SALE10")
  })

  it("never shows a part of a dong", () => {
    expect(afterTier(99_999, TIERS[0])).toBe(94_999)
    expect(afterTier(99_999, null)).toBe(99_999)
  })

  it("refuses an answer that is not a list of discounts", () => expect(() => readTiers({ tiers: [{ from: "5" }] })).toThrow())

  it("knows the server's codes from those of customers", () => {
    expect([tierFrom("GIAM-TU-5-AO"), tierFrom("SALE10"), tierFrom("GIAM-TU-X-AO")]).toEqual([5, null, null])
  })
})

const cart = {
  id: "cart_1", currency_code: "vnd",
  items: [
    { id: "a", title: "Tee", quantity: 3, unit_price: 100_000, adjustments: [{ code: "SALE10", amount: 28_500 }, { code: "GIAM-TU-5-AO", amount: 15_000 }] },
    { id: "b", title: "Tee", quantity: 3, unit_price: 100_000, adjustments: [{ code: "SALE10", amount: 28_500 }, { code: "GIAM-TU-5-AO", amount: 15_000 }] },
  ],
  shipping_methods: [{ shipping_option_id: "so_1", adjustments: [{ code: "FREESHIP", amount: 25_000 }] }],
  promotions: [{ code: "GIAM-TU-5-AO", is_automatic: true }, { code: "SALE10", is_automatic: false }],
  item_subtotal: 600_000, item_total: 513_000, original_shipping_total: 25_000, total: 513_000,
}

describe("cartTotals", () => {
  it("adds up, with the discount by quantity first", () => {
    const t = cartTotals(cart, true)
    expect(t).toMatchObject({ subtotal: 600_000, shipping: 25_000, other: 0, total: 513_000 })
    expect(t.discounts.map((d) => [d.code, d.amount])).toEqual([["GIAM-TU-5-AO", 30_000], ["SALE10", 57_000], ["FREESHIP", 25_000]])
    expect(t.subtotal + (t.shipping ?? 0) - sumOf(t.discounts) + t.other).toBe(t.total)
  })

  it("leaves the delivery out of the cart page", () => {
    expect(cartTotals({ ...cart, total: 999 }, false)).toMatchObject({ shipping: null, other: 0, total: 513_000 })
  })

  it("names what it cannot explain instead of hiding it", () => {
    expect(cartTotals({ ...cart, total: 520_000 }, true).other).toBe(7_000)
  })

  it("tells the customer's code from the shop's own discounts", () => {
    expect(typedCode(cart)).toBe("SALE10")
    expect(typedCode({ ...cart, promotions: [cart.promotions[0]] })).toBeNull()
  })
})

describe("discountsOf", () => {
  it("is empty for an order without any", () => expect(discountsOf([{}, { adjustments: null }], undefined)).toEqual([]))
})
