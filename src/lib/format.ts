import { t } from "@/lib/texts"

export function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount)
}

/** "100.000 – 200.000 ₫" */
export function priceRangeText({ from, to }: { from: number; to: number }): string {
  if (from === 0) return t("price.under", { price: formatVND(to) })
  return `${from.toLocaleString("vi-VN")} – ${formatVND(to)}`
}
