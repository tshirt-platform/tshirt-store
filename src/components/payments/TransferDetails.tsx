import { Loader2 } from "lucide-react"
import { formatVND } from "@/lib/format"
import type { TransferPayment } from "@/lib/payments/api"
import { CopyRow } from "./CopyRow"
import { QrPicture } from "./QrPicture"

/** Everything needed to send the money, while it has not arrived */
export function TransferDetails({ payment }: { payment: TransferPayment }) {
  const { transfer, received, status } = payment
  if (!transfer) {
    return (
      <p className="inked bg-white p-5">
        Cửa hàng đang đổi tài khoản nhận tiền. Đơn của bạn vẫn được giữ, hãy mở lại trang này sau ít phút.
      </p>
    )
  }
  return (
    <div className="space-y-5">
      {status === "partial" && (
        <p role="status" className="border-[2.5px] border-ink bg-sun p-4 font-semibold">
          Đã nhận {formatVND(received)}, còn thiếu {formatVND(transfer.amount)}. Mã QR bên dưới đã đổi theo số còn thiếu.
        </p>
      )}
      <section className="inked grid gap-6 bg-white p-5 md:grid-cols-[18rem_1fr] md:p-6" aria-label="Thông tin chuyển khoản">
        <div className="flex flex-col items-center gap-3">
          <QrPicture url={transfer.qr_url} />
          <p className="text-muted-foreground text-center text-sm md:hidden">
            Lưu ảnh (hoặc nhấn giữ ảnh), rồi trong app ngân hàng chọn quét QR từ thư viện ảnh.
          </p>
        </div>
        <div>
          <dl>
            <CopyRow label="Số tiền" value={formatVND(transfer.amount)} copy={String(transfer.amount)} strong />
            <CopyRow label="Nội dung" value={transfer.memo} strong />
            <CopyRow label="Số tài khoản" value={transfer.account} />
            <CopyRow label="Ngân hàng" value={transfer.bank} />
            <CopyRow label="Chủ tài khoản" value={transfer.holder} />
          </dl>
          <p className="mt-3 bg-sun/40 p-3 text-sm">
            Giữ nguyên nội dung <b>{transfer.memo}</b> thì đơn mới tự nhận được tiền.
          </p>
        </div>
      </section>
      <p className="flex items-center justify-center gap-2 text-sm" role="status">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Đang chờ tiền về. Chuyển xong, trang này tự cập nhật sau vài giây.
      </p>
    </div>
  )
}
