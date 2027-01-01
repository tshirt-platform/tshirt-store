import { askStore } from "@/lib/backend"
import { env } from "@/lib/env"
import { BackendError } from "@/lib/errors"
import { t } from "@/lib/texts"

export const PAY_METHODS = ["cod", "deposit", "full"] as const
export type PayMethod = (typeof PAY_METHODS)[number]

/** One way to pay the shop has switched on */
export interface PaymentOption {
  id: PayMethod
  provider_id: string
  /** Of a deposit: how much of the order is transferred first */
  percent: number | null
}

/** Where the transfer of one order stands. The server works every amount out from the order itself */
export interface TransferPayment {
  order_id: string
  display_id: number
  plan: "deposit" | "full"
  status: "waiting" | "partial" | "paid" | "canceled"
  total: number
  due: number
  received: number
  missing: number
  on_delivery: number
  to_return: number
  transfer: { bank: string; account: string; holder: string; memo: string; amount: number; qr_url: string } | null
}

const isKnown = (o: PaymentOption) => PAY_METHODS.includes(o.id)

export async function listPaymentOptions(): Promise<PaymentOption[]> {
  const { payment_options } = await askStore<{ payment_options: PaymentOption[] }>("/payment-options")
  return (payment_options ?? []).filter(isKnown)
}

/** Null when there is no such order, or it is not paid by transfer */
export async function fetchTransferPayment(orderId: string): Promise<TransferPayment | null> {
  try {
    const { payment } = await askStore<{ payment: TransferPayment }>(`/transfer-payments/${encodeURIComponent(orderId)}`)
    return payment ?? null
  } catch (e) {
    if (e instanceof BackendError && e.status === 404) return null
    throw e
  }
}

/** The QR picture as a file for the phone's share sheet; null when it cannot be had */
export async function fetchQrFile(orderId: string): Promise<File | null> {
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/transfer-payments/${encodeURIComponent(orderId)}/qr`, {
      headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
    })
    return res.ok ? new File([await res.blob()], `${t("qr.fileName")}.png`, { type: "image/png" }) : null
  } catch {
    return null
  }
}

export const paymentPath = (orderId: string) => `/orders/${encodeURIComponent(orderId)}/payment`
