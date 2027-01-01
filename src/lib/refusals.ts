import { z } from "zod"
import { t } from "@/lib/texts"

/** Why the backend would not do something: a code that stays the same, its own message, and what the text needs to know */
const refusal = z.object({
  code: z.string().optional().catch(undefined),
  message: z.string().optional().catch(undefined),
  values: z.record(z.string(), z.union([z.string(), z.number()])).optional().catch(undefined),
})
export type Refusal = z.infer<typeof refusal>

export const readRefusal = (body: unknown): Refusal => refusal.safeParse(body).data ?? {}

type Words = (values: NonNullable<Refusal["values"]>) => string | null

/** Our text for each code of the backend (tshirt-backend, lib/refusal.ts). Null when the answer lacks what the text needs */
const TEXTS: Record<string, Words> = {
  too_many_tries: () => t("fault.tooMany"),
  insufficient_inventory: () => t("fault.stock"),

  cart_closed: () => t("cart.error.closed"),
  cart_empty: () => t("cart.error.empty"),

  discount_too_many: () => t("discount.error.tooMany"),
  discount_empty: () => t("discount.error.typeCode"),
  discount_unknown: () => t("discount.error.unknown"),
  discount_expired: () => t("discount.error.expired"),
  discount_used_up: () => t("discount.error.usedUp"),
  discount_products: () => t("discount.error.products"),
  discount_more_products: () => t("discount.error.moreProducts"),
  discount_shipping: () => t("discount.error.shipping"),
  discount_email: () => t("discount.error.email"),
  discount_not_met: () => t("discount.error.notMet"),
  discount_better: () => t("discount.error.better"),
  discount_changed: () => t("checkout.error.discount"),

  shop_closed: ({ notice = "" }) => t("checkout.error.closed", { notice }).trim(),
  pay_method_off: () => t("checkout.error.payOff"),
  transfer_vnd_only: () => t("checkout.error.vndOnly"),
  deposit_changed: ({ percent }) => (percent === undefined ? null : t("checkout.error.deposit", { percent })),

  order_lookup_incomplete: () => t("lookup.error.incomplete"),
  order_not_found: () => t("lookup.error.notFound"),
}

/** Null for a code we have no text for: the message of the backend is shown then */
export function refusalText({ code, values = {} }: Refusal): string | null {
  return code && Object.hasOwn(TEXTS, code) ? TEXTS[code](values) : null
}
