import { formatVND } from "@/lib/format"
import type { TrackedJob, TrackedOrder } from "./api"

export const PROGRESS_STEPS = ["Đã đặt hàng", "Đang in", "Đang giao", "Đã nhận"] as const

export interface Progress {
  /** Index into PROGRESS_STEPS of the step the order is at */
  step: number
  cancelled: boolean
  /** The proof is approved and the shirt is about to be printed */
  approved?: boolean
  /** One line saying where the order is */
  headline: string
}

const CANCELLED: Progress = { step: 0, cancelled: true, headline: "Đơn hàng đã bị huỷ" }

/**
 * Where an order stands, from the state of its print jobs. Cancelled jobs are ignored
 * while others are live, and only when every job is cancelled is the order cancelled.
 * An order with no jobs yet has just been placed, and one whose transfer is missing is not printed until it arrives.
 */
export function deriveProgress(jobs: Pick<TrackedJob, "status">[], waitingForMoney = false, canceled = false): Progress {
  if (canceled) return CANCELLED
  const progress = progressOf(jobs)
  const held = waitingForMoney && progress.step === 0 && !progress.cancelled
  return held ? { step: 0, cancelled: false, headline: "Chờ bạn chuyển khoản" } : progress
}

function progressOf(jobs: Pick<TrackedJob, "status">[]): Progress {
  if (jobs.length === 0) return { step: 0, cancelled: false, headline: "Đơn hàng đã được ghi nhận" }

  const live = jobs.filter((j) => j.status !== "cancelled")
  if (live.length === 0) return CANCELLED

  const all = (...statuses: string[]) => live.every((j) => statuses.includes(j.status))
  const some = (...statuses: string[]) => live.some((j) => statuses.includes(j.status))

  if (all("delivered")) return { step: 3, cancelled: false, headline: "Đã giao hàng" }
  if (all("shipped", "delivered")) return { step: 2, cancelled: false, headline: "Đang giao hàng" }
  if (some("processing", "shipped", "delivered")) return { step: 1, cancelled: false, headline: "Đang in đơn của bạn" }
  if (some("proof_approved")) return { step: 0, cancelled: false, approved: true, headline: "Đã duyệt bản in, chuẩn bị in" }
  return { step: 0, cancelled: false, headline: "Đang xử lý đơn hàng" }
}

const JOB_LABELS: Record<string, string> = {
  pending: "Đang xử lý",
  proof_approved: "Đã duyệt bản in",
  processing: "Đang in",
  shipped: "Đang giao hàng",
  delivered: "Đã giao hàng",
  cancelled: "Đã huỷ",
}

export const jobLabel = (status: string): string => JOB_LABELS[status] ?? "Đang xử lý"

/** Tracking numbers of jobs that are on their way, without repeats */
export function trackingNumbers(jobs: Pick<TrackedJob, "status" | "tracking_number">[]): string[] {
  const numbers = jobs
    .filter((j) => j.tracking_number && (j.status === "shipped" || j.status === "delivered"))
    .map((j) => j.tracking_number as string)
  return [...new Set(numbers)]
}

function addWorkingDays(from: Date, days: number): Date {
  const d = new Date(from)
  let left = days
  while (left > 0) {
    d.setDate(d.getDate() + 1)
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1
  }
  return d
}

/** The "3-5 working days" promise as a date range counted from the order date */
export function deliveryWindow(orderedAt: string): { from: Date; to: Date } {
  const start = new Date(orderedAt)
  return { from: addWorkingDays(start, 3), to: addWorkingDays(start, 5) }
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cod: "Thanh toán khi nhận hàng (COD)",
  deposit: "Đặt cọc bằng chuyển khoản",
  full: "Chuyển khoản đủ",
}

/** What was paid by transfer and what is still to pay, one thing per line */
export function paymentLines(payment: TrackedOrder["payment"], delivered = false, canceled = false): string[] {
  const t = payment.transfer
  if (!t && canceled) return ["Đơn đã huỷ, không cần trả tiền"]
  if (!t) return [paymentStatusLabel(payment.method, payment.status, delivered)]
  const back = t.to_return > 0 ? [`Cửa hàng sẽ trả lại bạn ${formatVND(t.to_return)}`] : []
  if (t.waiting) {
    return t.received > 0
      ? [`Đã nhận ${formatVND(t.received)}, còn thiếu ${formatVND(t.missing)}`]
      : [`Cần chuyển ${formatVND(t.due)} để bắt đầu in`]
  }
  if (t.received === 0) return [canceled ? "Đơn đã huỷ, không cần chuyển khoản" : "Đơn này không phải trả tiền"]
  const rest = t.on_delivery > 0 ? [`${delivered ? "Đã trả" : "Trả"} ${formatVND(t.on_delivery)} khi nhận hàng`] : []
  return [`Đã nhận ${formatVND(t.received)} chuyển khoản`, ...rest, ...back]
}

/** Cash changes hands with the parcel, so a delivered COD order is a paid one */
export function paymentStatusLabel(method: string, status: string, delivered = false): string {
  if (status === "captured" || status === "completed") return "Đã thanh toán"
  if (method === "cod" && delivered) return "Đã trả tiền khi nhận hàng"
  return method === "cod" ? "Thu tiền khi giao hàng" : "Chưa thanh toán"
}
