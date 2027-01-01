import type { ShirtType } from "@tshirt-platform/shared"
import { lazyTexts, t } from "@/lib/texts"

/** What a customer calls the thing they are designing */
export function nounOf(type: ShirtType): string {
  if (type === "tote") return "túi"
  return type === "other" ? "sản phẩm" : "áo"
}

/** Its own frames could not be read, so nothing designed now would come out where it was drawn */
export const PRINT_BROKEN_MESSAGE = "Sản phẩm này đang chỉnh lại vùng in, tạm chưa đặt được"

/** "size M", but "một cỡ" for what comes in one size only */
export const sizeText = (size: string): string => (/cỡ|size/i.test(size) ? size.charAt(0).toLowerCase() + size.slice(1) : `size ${size}`)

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

/** What a shop with these products sells, in as few words as cover it */
export function nounsOf(types: ShirtType[]): string[] {
  const nouns = [...new Set(types.map(nounOf))]
  return nouns.includes("sản phẩm") ? ["sản phẩm"] : nouns
}

/** "a, b hoặc c" */
export const listed = (words: string[], last: string): string =>
  words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + last + words[words.length - 1]
