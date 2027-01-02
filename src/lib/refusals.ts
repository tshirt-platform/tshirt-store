import { z } from "zod"
import { formatVND } from "@/lib/format"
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
  too_many_of_one: ({ most }) => (most === undefined ? null : t("cart.error.tooMany", { most })),
  cart_empty: () => t("cart.error.empty"),

  price_changed: () => t("group.error.price"),
  group_broken: () => t("group.error.broken"),
  group_too_large: ({ most }) => (most === undefined ? null : t("group.error.tooLarge", { most })),
  group_needs_deposit: ({ from }) => (from === undefined ? null : t("group.payAhead", { from })),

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
  discount_minimum: ({ from, missing }) =>
    typeof from === "number" && typeof missing === "number" ? t("discount.error.minimum", { from: formatVND(from), missing: formatVND(missing) }) : null,
  discount_better: () => t("discount.error.better"),
  discount_changed: () => t("checkout.error.discount"),

  shop_closed: ({ notice = "" }) => t("checkout.error.closed", { notice }).trim(),
  pay_method_off: () => t("checkout.error.payOff"),
  transfer_vnd_only: () => t("checkout.error.vndOnly"),
  deposit_changed: ({ percent }) => (percent === undefined ? null : t("checkout.error.deposit", { percent })),

  order_lookup_incomplete: () => t("lookup.error.incomplete"),
  order_not_found: () => t("lookup.error.notFound"),

  ai_resting: () => t("ai.resting"),
  ai_failed: () => t("ai.failed"),
  ai_busy: () => t("ai.crowded"),
  ai_refused: () => t("ai.refused"),
  ai_timeout: () => t("ai.timeout"),
  ai_still_running: () => t("ai.stillRunning"),
  ai_shop_limit: () => t("ai.limit.shop"),
  ai_customer_limit: () => t("ai.limit.customer"),
  ai_network_limit: () => t("ai.limit.network"),
  ai_address_limit: () => t("ai.limit.address"),
  ai_brand: ({ brand }) => (brand === undefined ? null : t("ai.brand", { brand })),
  ai_not_a_person: () => t("ai.notPerson", { button: t("ai.draw") }),
  ai_prompt_short: () => t("ai.short"),
  ai_prompt_long: ({ count }) => (count === undefined ? null : t("ai.long", { count })),
  ai_request_invalid: () => t("ai.invalid"),
  ai_job_gone: () => t("ai.gone"),
  ai_picture_gone: () => t("ai.gone"),
  ai_pictures_busy: () => t("ai.downloads"),
  ai_picture_unread: () => t("ai.unread"),

  too_many_uploads: () => t("save.tooMany"),
  upload_invalid: () => t("save.badFile"),
  upload_bad_file: () => t("save.badFile"),
  upload_too_large: () => t("save.tooLarge"),
  storage_missing: () => t("save.noStorage"),
  storage_failed: () => t("save.storage"),
  design_not_found: () => t("open.cart.failed"),
  design_unread: () => t("open.cart.failed"),
}

/** Null for a code we have no text for: the message of the backend is shown then */
export function refusalText({ code, values = {} }: Refusal): string | null {
  return code && Object.hasOwn(TEXTS, code) ? TEXTS[code](values) : null
}
