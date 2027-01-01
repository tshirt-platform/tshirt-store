import { t } from "@/lib/texts"
import type { PaymentOption } from "./api"

/** The ways to pay the shop has switched on, in one or two sentences for a page that comes before checkout */
export function payWords(options: PaymentOption[]): string {
  const has = (id: PaymentOption["id"]) => options.find((o) => o.id === id)
  const deposit = has("deposit")
  const ways = [
    ...(has("cod") ? [t("payWords.cod")] : []),
    ...(deposit ? [deposit.percent ? t("payWords.depositPercent", { percent: deposit.percent }) : t("payWords.deposit")] : []),
    ...(has("full") ? [t("payWords.full")] : []),
  ]
  if (ways.length === 0) return t("payWords.unknown")
  const last = ways.pop() ?? ""
  const list = ways.length > 0 ? t("payWords.or", { first: ways.join(", "), last }) : last
  const printed = deposit || has("full") ? ` ${t("payWords.printed")}` : ""
  return `${list[0].toUpperCase()}${list.slice(1)}.${printed}`
}
