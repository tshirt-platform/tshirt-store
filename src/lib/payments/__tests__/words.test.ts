import { describe, expect, it } from "vitest"
import type { PaymentOption } from "../api"
import { payWords } from "../words"

const cod: PaymentOption = { id: "cod", provider_id: "pp_system_default", percent: null }
const deposit: PaymentOption = { id: "deposit", provider_id: "pp_sepay_deposit", percent: 50 }
const full: PaymentOption = { id: "full", provider_id: "pp_sepay_full", percent: null }

describe("payWords", () => {
  it("names only what the shop has switched on", () => {
    expect(payWords([cod])).toBe("Trả tiền mặt khi nhận hàng.")
    expect(payWords([deposit, full])).toBe("Cọc trước 50% rồi trả nốt khi nhận hoặc chuyển khoản đủ. Đơn chuyển khoản được in sau khi tiền về.")
    expect(payWords([cod, deposit, full])).toBe(
      "Trả tiền mặt khi nhận hàng, cọc trước 50% rồi trả nốt khi nhận hoặc chuyển khoản đủ. Đơn chuyển khoản được in sau khi tiền về.",
    )
  })

  it("promises nothing when the ways to pay are not known", () => {
    expect(payWords([])).toBe("Các cách trả tiền hiện ở bước thanh toán.")
  })
})
