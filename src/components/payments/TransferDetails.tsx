import { Loader2 } from "lucide-react"
import { formatVND } from "@/lib/format"
import type { TransferPayment } from "@/lib/payments/api"
import { t } from "@/lib/texts"
import { rich } from "@/lib/texts/rich"
import { CopyRow } from "./CopyRow"
import { QrPicture } from "./QrPicture"

/** Everything needed to send the money, while it has not arrived */
export function TransferDetails({ payment }: { payment: TransferPayment }) {
  const { transfer, received, status } = payment
  if (!transfer) {
    return (
      <p className="inked bg-white p-5">
        {t("transfer.noAccount")}
      </p>
    )
  }
  return (
    <div className="space-y-5">
      {status === "partial" && (
        <p role="status" className="border-[2.5px] border-ink bg-sun p-4 font-semibold">
          {t("transfer.short", { received: formatVND(received), missing: formatVND(transfer.amount) })}
        </p>
      )}
      <section className="inked grid gap-6 bg-white p-5 md:grid-cols-[18rem_1fr] md:p-6" aria-label={t("transfer.details")}>
        <div className="flex flex-col items-center gap-3">
          <QrPicture url={transfer.qr_url} orderId={payment.order_id} />
        </div>
        <div>
          <dl>
            <CopyRow label={t("transfer.amount")} value={formatVND(transfer.amount)} copy={String(transfer.amount)} strong />
            <CopyRow label={t("transfer.memo")} value={transfer.memo} strong />
            <CopyRow label={t("transfer.account")} value={transfer.account} />
            <CopyRow label={t("transfer.bank")} value={transfer.bank} />
            <CopyRow label={t("transfer.holder")} value={transfer.holder} />
          </dl>
          <p className="mt-3 bg-sun-soft p-3 text-sm">
            {rich("transfer.keepMemo", { memo: <b>{transfer.memo}</b> })}
          </p>
        </div>
      </section>
      <p className="flex items-center justify-center gap-2 text-sm" role="status">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {t("transfer.watching")}
      </p>
    </div>
  )
}
