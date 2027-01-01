import { describe, expect, it } from "vitest"
import { BackendError, friendlyError, isNetworkError, ShownError } from "../errors"

describe("isNetworkError", () => {
  it.each(["Failed to fetch", "NetworkError when attempting to fetch resource.", "Load failed"])(
    "recognises the browser's %j",
    (message) => expect(isNetworkError(new TypeError(message))).toBe(true)
  )

  it("does not mistake other errors for it", () => {
    expect(isNetworkError(new Error("Failed to fetch"))).toBe(false)
    expect(isNetworkError(new TypeError("x is not a function"))).toBe(false)
    expect(isNetworkError("Failed to fetch")).toBe(false)
  })
})

describe("friendlyError", () => {
  it("replaces a network failure with something the customer can act on", () => {
    expect(friendlyError(new TypeError("Failed to fetch"), "fallback")).toMatch(/kết nối/)
  })

  it("passes through a real message and falls back otherwise", () => {
    expect(friendlyError(new Error("Hết hàng"), "fallback")).toBe("Hết hàng")
    expect(friendlyError(new Error(""), "fallback")).toBe("fallback")
    expect(friendlyError("boom", "fallback")).toBe("fallback")
    expect(friendlyError(undefined, "fallback")).toBe("fallback")
  })

  it("never shows what a browser or a library says to itself", () => {
    expect(friendlyError(new TypeError("x is not a function"), "fallback")).toBe("fallback")
    expect(friendlyError(new Error("Cart cart_1 is already completed."), "fallback")).toBe("fallback")
    expect(friendlyError(new DOMException("The operation timed out.", "TimeoutError"), "fallback")).toMatch(/kết nối/)
  })

  it("shows a text of the catalog in whatever words the shop gave it", () => {
    expect(friendlyError(new ShownError("Sold out"), "fallback")).toBe("Sold out")
  })

  it("has its own text for a code it knows, and the message of the backend for one it does not", () => {
    expect(friendlyError(new BackendError(400, { code: "shop_closed", message: "x", values: { notice: "Nghỉ tới 5/1." } }), "fallback")).toMatch(/Nghỉ tới 5\/1\.$/)
    expect(friendlyError(new BackendError(409, { code: "new", message: "Chưa bán ở đây" }), "fallback")).toBe("Chưa bán ở đây")
    expect(friendlyError(new BackendError(400, { code: "deposit_changed", message: "Mức cọc đã đổi" }), "fallback")).toBe("Mức cọc đã đổi")
    expect(friendlyError(new BackendError(409, { code: "toString", message: "English" }), "fallback")).toBe("fallback")
  })
})
