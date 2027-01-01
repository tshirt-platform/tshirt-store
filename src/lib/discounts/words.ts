import { t } from "@/lib/texts"
import type { Discount } from "./view"

/** What a discount is called in a list of amounts. `piece` is what the cart is counted in */
export const discountName = (d: Discount, piece = t("noun.product")): string =>
  d.tier_from === null ? t("discount.row", { code: d.code }) : t("tier.row", { from: d.tier_from, noun: piece })
