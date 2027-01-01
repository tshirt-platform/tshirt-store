"use client"

import { use } from "react"
import Link from "next/link"
import { Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TransferDetails } from "@/components/payments/TransferDetails"
import { useTransferPayment } from "@/hooks/useTransferPayment"
import { formatVND } from "@/lib/format"
import { orderNumber } from "@/lib/orders/api"
import type { TransferPayment } from "@/lib/payments/api"
import { lazyTexts, t } from "@/lib/texts"

const HEADING: Record<TransferPayment["status"], string> = lazyTexts({
  waiting: "transfer.waiting.title", partial: "transfer.partial.title", paid: "transfer.paid.title", canceled: "transfer.canceled.title",
})

/** What has happened and what is still to do, in one or two sentences */
function lead(p: TransferPayment): string {
  const number = orderNumber(p.display_id)
  const [due, received, later] = [formatVND(p.due), formatVND(p.received), formatVND(p.on_delivery)]
  const rest = p.on_delivery > 0
  if (p.status === "canceled") return p.to_return > 0 ? t("transfer.canceled.back", { number, amount: formatVND(p.to_return) }) : t("transfer.canceled", { number })
  if (p.status === "paid") {
    if (p.total === 0) return t("transfer.free", { number })
    return rest ? t("transfer.paid.deposit", { number, received, later }) : t("transfer.paid.full", { number, received })
  }
  if (p.status === "partial") return rest ? t("transfer.partial.deposit", { number, due, later }) : t("transfer.partial.full", { number, due })
  return rest ? t("transfer.waiting.deposit", { number, due, later }) : t("transfer.waiting.full", { number, due })
}

export default function TransferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { payment, error, retry } = useTransferPayment(id)

  if (!payment) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-24 text-center">
        {payment === null && <p className="text-sm">{t("transfer.unknown")}</p>}
        {payment === undefined && error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {payment === undefined && !error && <Loader2 className="size-6 animate-spin" aria-label={t("transfer.loading")} />}
        {payment === null && <Button asChild><Link href="/orders">{t("transfer.lookup")}</Link></Button>}
        {payment === undefined && error && <Button variant="outline" onClick={retry}>{t("transfer.retry")}</Button>}
      </div>
    )
  }

  const open = payment.status === "waiting" || payment.status === "partial"
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <header className="space-y-3" aria-live="polite">
        {payment.status === "paid" && (
          <span className="flex size-14 items-center justify-center rounded-full bg-leaf text-white"><Check className="size-7" aria-hidden /></span>
        )}
        <h1 className="display text-6xl lg:text-8xl">{payment.status === "paid" && payment.total === 0 ? t("transfer.free.title") : HEADING[payment.status]}</h1>
        <p className="max-w-2xl">{lead(payment)}</p>
        {payment.status === "paid" && payment.to_return > 0 && (
          <p className="max-w-2xl border-[2.5px] border-ink bg-sun p-3">
            {t("transfer.tooMuch", { amount: formatVND(payment.to_return) })}
          </p>
        )}
      </header>

      {open && <TransferDetails payment={payment} />}
      {open && error && <p role="alert" className="text-center text-sm text-destructive">{t("transfer.notChecked", { reason: error })}</p>}

      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild variant={open ? "outline" : "default"}>
          <Link href={`/orders/${encodeURIComponent(id)}`}>{t("transfer.track")}</Link>
        </Button>
        {!open && <Button asChild variant="outline"><Link href="/products">{t("transfer.more")}</Link></Button>}
      </div>
      {open && (
        <p className="text-muted-foreground text-center text-sm">
          {t("transfer.sendLater")}
        </p>
      )}
    </div>
  )
}
