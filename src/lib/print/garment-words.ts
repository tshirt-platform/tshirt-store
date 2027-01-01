import type { ShirtType } from "@tshirt-platform/shared"
import { lazyTexts, t } from "@/lib/texts"

/** What a customer calls the thing they are designing. For a sentence: compare types, never these words */
export function nounOf(type: ShirtType): string {
  if (type === "tote") return t("noun.bag")
  return type === "other" ? t("noun.product") : t("noun.shirt")
}

/** Whether it is called a shirt */
export const isShirt = (type: ShirtType): boolean => type !== "tote" && type !== "other"

/** Its own frames could not be read, so nothing designed now would come out where it was drawn */
export const printBrokenMessage = (): string => t("unavailable.print")

/** A size whose name says by itself that it is one, such as "Một cỡ" */
export const saysSize = (size: string): boolean => /cỡ|size/i.test(size) || size === t("size.one")

/** "size M", but "một cỡ" for what comes in one size only */
export const sizeText = (size: string): string => (saysSize(size) ? size.charAt(0).toLowerCase() + size.slice(1) : t("size.named", { size }))

export const capital = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1)

/** Kinds of products in the order the shop shows them, as the filter names them */
export const TYPE_LABEL: Record<ShirtType, string> = lazyTexts({
  tshirt: "type.tshirt",
  longsleeve: "type.longsleeve",
  polo: "type.polo",
  hoodie: "type.hoodie",
  tote: "type.tote",
  other: "type.other",
})

/** The same, standing by itself: "Khác" alone says nothing outside a list */
export const kindName = (type: ShirtType): string => (type === "other" ? t("type.otherProduct") : TYPE_LABEL[type])

/** "a, b hoặc c" */
export const anyOf = (words: string[]): string =>
  words.length < 2 ? words.join("") : t("shop.kinds.or", { first: words.slice(0, -1).join(", "), last: words[words.length - 1] })
