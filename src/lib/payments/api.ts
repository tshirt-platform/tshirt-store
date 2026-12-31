import { env } from "@/lib/env"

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

async function get<T>(path: string, fallback: string): Promise<{ status: number; body: T & { message?: string } }> {
  const res = await fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}${path}`, {
    headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
    cache: "no-store",
  })
  const body = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok && res.status !== 404) throw new Error(body.message ?? `${fallback} (${res.status})`)
  return { status: res.status, body }
}

const isKnown = (o: PaymentOption) => PAY_METHODS.includes(o.id)

export async function listPaymentOptions(): Promise<PaymentOption[]> {
  const { body } = await get<{ payment_options?: PaymentOption[] }>("/store/payment-options", "Không tải được cách thanh toán")
  return (body.payment_options ?? []).filter(isKnown)
}

/** Null when there is no such order, or it is not paid by transfer */
export async function fetchTransferPayment(orderId: string): Promise<TransferPayment | null> {
  const path = `/store/transfer-payments/${encodeURIComponent(orderId)}`
  const { status, body } = await get<{ payment?: TransferPayment }>(path, "Không kiểm tra được thanh toán")
  return status === 404 ? null : (body.payment ?? null)
}

/** The QR picture as a file for the phone's share sheet; null when it cannot be had */
export async function fetchQrFile(orderId: string): Promise<File | null> {
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/transfer-payments/${encodeURIComponent(orderId)}/qr`, {
      headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
    })
    return res.ok ? new File([await res.blob()], "ma-qr-chuyen-khoan.png", { type: "image/png" }) : null
  } catch {
    return null
  }
}

export const paymentPath = (orderId: string) => `/orders/${encodeURIComponent(orderId)}/payment`
