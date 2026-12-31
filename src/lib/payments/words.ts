import type { PaymentOption } from "./api"

const NOT_KNOWN = "Các cách trả tiền hiện ở bước thanh toán."

/** The ways to pay the shop has switched on, in one or two sentences for a page that comes before checkout */
export function payWords(options: PaymentOption[]): string {
  const has = (id: PaymentOption["id"]) => options.find((o) => o.id === id)
  const deposit = has("deposit")
  const ways = [
    ...(has("cod") ? ["trả tiền mặt khi nhận hàng"] : []),
    ...(deposit ? [deposit.percent ? `cọc trước ${deposit.percent}% rồi trả nốt khi nhận` : "cọc trước rồi trả nốt khi nhận"] : []),
    ...(has("full") ? ["chuyển khoản đủ"] : []),
  ]
  if (ways.length === 0) return NOT_KNOWN
  const last = ways.pop() ?? ""
  const list = ways.length > 0 ? `${ways.join(", ")} hoặc ${last}` : last
  const printed = deposit || has("full") ? " Đơn chuyển khoản được in sau khi tiền về." : ""
  return `${list[0].toUpperCase()}${list.slice(1)}.${printed}`
}
