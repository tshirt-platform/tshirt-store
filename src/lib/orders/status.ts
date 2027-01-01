import { formatVND } from "@/lib/format"
import { lazyTexts, t } from "@/lib/texts"
import type { TrackedJob, TrackedOrder } from "./api"

const STEPS = lazyTexts({ placed: "progress.step.placed", printing: "progress.step.printing", shipping: "progress.step.shipping", received: "progress.step.received" })

/** The steps every order takes, in their order */
export const progressSteps = (): string[] => [STEPS.placed, STEPS.printing, STEPS.shipping, STEPS.received]

export interface Progress {
  /** Index into progressSteps() of the step the order is at */
  step: number
  cancelled: boolean
  /** The proof is approved and the shirt is about to be printed */
  approved?: boolean
  /** One line saying where the order is */
  headline: string
}

const cancelledProgress = (): Progress => ({ step: 0, cancelled: true, headline: t("progress.now.cancelled") })

/**
 * Where an order stands, from the state of its print jobs. Cancelled jobs are ignored
 * while others are live, and only when every job is cancelled is the order cancelled.
 * An order with no jobs yet has just been placed, and one whose transfer is missing is not printed until it arrives.
 */
export function deriveProgress(jobs: Pick<TrackedJob, "status">[], waitingForMoney = false, canceled = false): Progress {
  if (canceled) return cancelledProgress()
  const progress = progressOf(jobs)
  const held = waitingForMoney && progress.step === 0 && !progress.cancelled
  return held ? { step: 0, cancelled: false, headline: t("progress.now.waiting") } : progress
}

function progressOf(jobs: Pick<TrackedJob, "status">[]): Progress {
  if (jobs.length === 0) return { step: 0, cancelled: false, headline: t("progress.now.placed") }

  const live = jobs.filter((j) => j.status !== "cancelled")
  if (live.length === 0) return cancelledProgress()

  const all = (...statuses: string[]) => live.every((j) => statuses.includes(j.status))
  const some = (...statuses: string[]) => live.some((j) => statuses.includes(j.status))

  if (all("delivered")) return { step: 3, cancelled: false, headline: t("progress.now.delivered") }
  if (all("shipped", "delivered")) return { step: 2, cancelled: false, headline: t("progress.now.shipping") }
  if (some("processing", "shipped", "delivered")) return { step: 1, cancelled: false, headline: t("progress.now.printing") }
  if (some("proof_approved")) return { step: 0, cancelled: false, approved: true, headline: t("progress.now.approved") }
  return { step: 0, cancelled: false, headline: t("progress.now.handling") }
}

const JOB_LABELS: Record<string, string> = lazyTexts({
  pending: "job.pending",
  proof_approved: "job.approved",
  processing: "job.printing",
  shipped: "job.shipped",
  delivered: "job.delivered",
  cancelled: "job.cancelled",
})

export const jobLabel = (status: string): string => JOB_LABELS[status] ?? t("job.pending")

/** Tracking numbers of jobs that are on their way, without repeats */
export function trackingNumbers(jobs: Pick<TrackedJob, "status" | "tracking_number">[]): string[] {
  const numbers = jobs
    .filter((j) => j.tracking_number && (j.status === "shipped" || j.status === "delivered"))
    .map((j) => j.tracking_number as string)
  return [...new Set(numbers)]
}

const METHODS: Record<string, string> = lazyTexts({ cod: "pay.cod.title", deposit: "paid.method.deposit", full: "pay.full.title" })

export const paymentMethodLabel = (method: string): string => METHODS[method] ?? t("paid.method.other")

/** What was paid by transfer and what is still to pay, one thing per line */
export function paymentLines(payment: TrackedOrder["payment"], delivered = false, canceled = false): string[] {
  const sent = payment.transfer
  if (!sent && canceled) return [t("paid.cancelled")]
  if (!sent) return [paymentStatusLabel(payment.method, payment.status, delivered)]
  if (sent.waiting) {
    return sent.received > 0
      ? [t("paid.transfer.missing", { received: formatVND(sent.received), missing: formatVND(sent.missing) })]
      : [t("paid.transfer.due", { amount: formatVND(sent.due) })]
  }
  if (sent.received === 0) return [canceled ? t("paid.cancelled.transfer") : t("paid.free")]
  const later = { amount: formatVND(sent.on_delivery) }
  return [
    t("paid.transfer.received", { amount: formatVND(sent.received) }),
    ...(sent.on_delivery > 0 ? [delivered ? t("paid.rest.done", later) : t("paid.rest.later", later)] : []),
    ...(sent.to_return > 0 ? [t("paid.back", { amount: formatVND(sent.to_return) })] : []),
  ]
}

/** Cash changes hands with the parcel, so a delivered COD order is a paid one */
export function paymentStatusLabel(method: string, status: string, delivered = false): string {
  if (status === "captured" || status === "completed") return t("paid.done")
  if (method === "cod" && delivered) return t("paid.cash.done")
  return method === "cod" ? t("paid.cash.later") : t("paid.not")
}
