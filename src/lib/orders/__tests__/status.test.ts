import { describe, expect, it } from "vitest"
import { deliveryWindow, deriveProgress, jobLabel, paymentLines, paymentStatusLabel, trackingNumbers } from "../status"

const jobs = (...statuses: string[]) => statuses.map((status) => ({ status }))

describe("deriveProgress", () => {
  it("says when the proof is approved and nothing is printed yet", () => {
    expect(deriveProgress(jobs("proof_approved", "pending")).approved).toBe(true)
    expect(deriveProgress(jobs("pending")).approved).toBeUndefined()
  })

  it("treats an order with no print jobs yet as just placed", () => {
    expect(deriveProgress([])).toMatchObject({ step: 0, cancelled: false })
  })

  it.each([
    [["pending"], 0, "Đang xử lý đơn hàng"],
    [["proof_approved"], 0, "Đã duyệt bản in, chuẩn bị in"],
    [["processing"], 1, "Đang in đơn của bạn"],
    [["shipped"], 2, "Đang giao hàng"],
    [["delivered"], 3, "Đã giao hàng"],
  ])("maps %j to step %i", (statuses, step, headline) => {
    expect(deriveProgress(jobs(...statuses))).toMatchObject({ step, cancelled: false, headline })
  })

  it("stays at printing until every side has shipped", () => {
    expect(deriveProgress(jobs("shipped", "processing")).step).toBe(1)
    expect(deriveProgress(jobs("shipped", "pending")).step).toBe(1)
    expect(deriveProgress(jobs("shipped", "shipped")).step).toBe(2)
  })

  it("is delivered only when every live job is, and is delivering while some are still on the way", () => {
    expect(deriveProgress(jobs("delivered", "delivered")).step).toBe(3)
    expect(deriveProgress(jobs("delivered", "shipped")).step).toBe(2)
  })

  it("ignores a cancelled side while another is live", () => {
    expect(deriveProgress(jobs("cancelled", "processing"))).toMatchObject({ step: 1, cancelled: false })
    expect(deriveProgress(jobs("cancelled", "delivered")).step).toBe(3)
  })

  it("is cancelled only when every job is", () => {
    expect(deriveProgress(jobs("cancelled", "cancelled"))).toMatchObject({ cancelled: true })
  })
})

it("believes a cancelled order over its prints", () => {
  expect(deriveProgress(jobs("pending"), true, true)).toMatchObject({ cancelled: true, headline: "Đơn hàng đã bị huỷ" })
  expect(paymentLines({ method: "cod", status: "canceled" }, false, true)).toEqual(["Đơn đã huỷ, không cần trả tiền"])
})

describe("an order paid by transfer", () => {
  const vnd = (s: string) => s.replace(/\s/g, " ")
  const lines = (over: object, delivered = false, canceled = false) =>
    paymentLines({ method: "deposit", status: "authorized", transfer: { waiting: false, due: 112000, received: 0, missing: 0, on_delivery: 112000, to_return: 0, ...over } }, delivered, canceled).map(vnd)

  it("waits before the first step, but never hides where the shirts really are", () => {
    expect(deriveProgress(jobs("pending"), true)).toMatchObject({ step: 0, headline: "Chờ bạn chuyển khoản" })
    expect(deriveProgress(jobs("processing"), true).step).toBe(1)
    expect(deriveProgress(jobs("cancelled"), true).cancelled).toBe(true)
  })

  it("says what was received and what is still to pay", () => {
    expect(lines({ waiting: true, missing: 112000 })).toEqual(["Cần chuyển 112.000 ₫ để bắt đầu in"])
    expect(lines({ waiting: true, received: 50000, missing: 62000 })).toEqual(["Đã nhận 50.000 ₫, còn thiếu 62.000 ₫"])
    expect(lines({ received: 112000 })).toEqual(["Đã nhận 112.000 ₫ chuyển khoản", "Trả 112.000 ₫ khi nhận hàng"])
    expect(lines({ received: 112000 }, true)[1]).toBe("Đã trả 112.000 ₫ khi nhận hàng")
    expect(lines({ received: 250000, on_delivery: 0, to_return: 26000 })).toEqual(["Đã nhận 250.000 ₫ chuyển khoản", "Cửa hàng sẽ trả lại bạn 26.000 ₫"])
    expect(lines({ on_delivery: 0 }, false, true)).toEqual(["Đơn đã huỷ, không cần chuyển khoản"])
    expect(lines({ on_delivery: 0 })).toEqual(["Đơn này không phải trả tiền"])
  })
})

describe("labels", () => {
  it("names every job status and falls back for an unknown one", () => {
    expect(jobLabel("processing")).toBe("Đang in")
    expect(jobLabel("cancelled")).toBe("Đã huỷ")
    expect(jobLabel("something-new")).toBe("Đang xử lý")
  })

  it("says cash is collected on delivery until it is paid", () => {
    expect(paymentStatusLabel("cod", "authorized")).toBe("Thu tiền khi giao hàng")
    expect(paymentStatusLabel("cod", "authorized", true)).toBe("Đã trả tiền khi nhận hàng")
    expect(paymentStatusLabel("other", "not_paid", true)).toBe("Chưa thanh toán")
    expect(paymentStatusLabel("cod", "captured")).toBe("Đã thanh toán")
    expect(paymentStatusLabel("other", "not_paid")).toBe("Chưa thanh toán")
  })
})

describe("trackingNumbers", () => {
  it("lists numbers of jobs on their way, once each", () => {
    expect(
      trackingNumbers([
        { status: "shipped", tracking_number: "VN123" },
        { status: "delivered", tracking_number: "VN123" },
        { status: "processing", tracking_number: "VN999" },
        { status: "shipped", tracking_number: null },
      ])
    ).toEqual(["VN123"])
  })
})

describe("deliveryWindow", () => {
  it("counts working days, skipping the weekend", () => {
    // Friday 2026-09-18: 3 working days is Wed 23, 5 is Fri 25
    const { from, to } = deliveryWindow("2026-09-18T10:00:00")
    expect(from.getDate()).toBe(23)
    expect(to.getDate()).toBe(25)
    expect(from.getDay()).toBe(3)
    expect(to.getDay()).toBe(5)
  })
})
