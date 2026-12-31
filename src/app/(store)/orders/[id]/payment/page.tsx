"use client"

import { use } from "react"
import Link from "next/link"
import { Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TransferDetails } from "@/components/payments/TransferDetails"
import { useTransferPayment } from "@/hooks/useTransferPayment"
import { formatVND } from "@/lib/format"
import type { TransferPayment } from "@/lib/payments/api"

const HEADING: Record<TransferPayment["status"], string> = {
  waiting: "Chuyển khoản", partial: "Còn thiếu", paid: "Đã nhận tiền", canceled: "Đơn đã huỷ",
}

function lead(p: TransferPayment): string {
  if (p.status === "paid" && p.total === 0) return `Đơn #${p.display_id} không phải trả tiền. Cửa hàng sẽ bắt đầu in.`
  if (p.status === "paid") {
    const later = p.on_delivery > 0 ? `Khi nhận áo bạn trả nốt ${formatVND(p.on_delivery)}.` : "Khi nhận áo bạn không phải trả gì nữa."
    return `Cửa hàng đã nhận ${formatVND(p.received)} cho đơn #${p.display_id} và sẽ bắt đầu in. ${later}`
  }
  if (p.status === "canceled") {
    return p.to_return > 0
      ? `Đơn #${p.display_id} đã huỷ. Cửa hàng sẽ liên hệ để trả lại bạn ${formatVND(p.to_return)}.`
      : `Đơn #${p.display_id} đã huỷ, bạn không cần chuyển khoản nữa.`
  }
  const later = p.on_delivery > 0 ? `, ${formatVND(p.on_delivery)} còn lại trả khi nhận áo` : ""
  if (p.status === "partial") return `Đơn #${p.display_id} cần đủ ${formatVND(p.due)}${p.plan === "deposit" ? " tiền cọc" : ""} thì cửa hàng mới bắt đầu in${later}.`
  return `Đơn #${p.display_id} đã được ghi nhận. Bạn chuyển ${formatVND(p.due)}${p.plan === "deposit" ? " tiền cọc" : ""} để cửa hàng bắt đầu in${later}.`
}

export default function TransferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { payment, error, retry } = useTransferPayment(id)

  if (!payment) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-24 text-center">
        {payment === null && <p className="text-sm">Không tìm thấy đơn cần chuyển khoản ở địa chỉ này.</p>}
        {payment === undefined && error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {payment === undefined && !error && <Loader2 className="size-6 animate-spin" aria-label="Đang tải" />}
        {payment === null && <Button asChild><Link href="/orders">Tra cứu đơn hàng</Link></Button>}
        {payment === undefined && error && <Button variant="outline" onClick={retry}>Thử lại</Button>}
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
        <h1 className="display text-6xl lg:text-8xl">{payment.status === "paid" && payment.total === 0 ? "Đã nhận đơn" : HEADING[payment.status]}</h1>
        <p className="max-w-2xl">{lead(payment)}</p>
        {payment.status === "paid" && payment.to_return > 0 && (
          <p className="max-w-2xl border-[2.5px] border-ink bg-sun p-3">
            Bạn đã chuyển dư {formatVND(payment.to_return)}. Cửa hàng sẽ liên hệ để trả lại.
          </p>
        )}
      </header>

      {open && <TransferDetails payment={payment} />}
      {open && error && <p role="alert" className="text-center text-sm text-destructive">Chưa kiểm tra được: {error} Trang sẽ tự thử lại.</p>}

      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild variant={open ? "outline" : "default"}>
          <Link href={`/orders/${encodeURIComponent(id)}`}>Theo dõi đơn hàng</Link>
        </Button>
        {!open && <Button asChild variant="outline"><Link href="/products">Thiết kế thêm</Link></Button>}
      </div>
      {open && (
        <p className="text-muted-foreground text-center text-sm">
          Muốn chuyển sau, bạn mở lại trang này từ mục Theo dõi đơn hàng.
        </p>
      )}
    </div>
  )
}
