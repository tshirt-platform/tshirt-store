import { Banknote, HandCoins, QrCode } from "lucide-react"
import { splitTotal } from "@/lib/payments/amounts"
import type { PayMethod, PaymentOption } from "@/lib/payments/api"
import { formatVND } from "@/lib/format"
import { cn } from "@/lib/utils"

interface Props {
  options: PaymentOption[]
  value: PayMethod | null
  onChange: (method: PayMethod) => void
  /** Null while the shipping price is not known yet */
  total: number | null
}

const ICON: Record<PayMethod, typeof Banknote> = { cod: Banknote, deposit: HandCoins, full: QrCode }

function wordsOf(option: PaymentOption, total: number | null): { title: string; hint: string } {
  const split = total === null ? null : splitTotal(option, total)
  if (option.id === "cod") return { title: "Thanh toán khi nhận hàng (COD)", hint: "Trả tiền mặt cho người giao khi nhận áo" }
  if (option.id === "full") {
    return { title: "Chuyển khoản đủ", hint: "Quét mã QR sau khi đặt hàng, lúc nhận áo không phải trả gì" }
  }
  return {
    title: `Đặt cọc ${option.percent}% bằng chuyển khoản`,
    hint: split
      ? `Chuyển trước ${formatVND(split.now)}, trả ${formatVND(split.later)} khi nhận áo`
      : "Chuyển một phần trước, phần còn lại trả khi nhận áo",
  }
}

export function PaymentMethods({ options, value, onChange, total }: Props) {
  return (
    <div role="radiogroup" aria-label="Phương thức thanh toán" className="space-y-2">
      {options.map((option) => {
        const Icon = ICON[option.id]
        const { title, hint } = wordsOf(option, total)
        return (
          <label
            key={option.id}
            className={cn(
              "flex cursor-pointer items-start gap-3 border-[2.5px] border-line bg-white p-3 text-sm",
              value === option.id && "border-ink"
            )}
          >
            <input
              type="radio"
              name="paymentMethod"
              value={option.id}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
              className="mt-1"
            />
            <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="text-muted-foreground block text-sm">{hint}</span>
            </span>
          </label>
        )
      })}
    </div>
  )
}
