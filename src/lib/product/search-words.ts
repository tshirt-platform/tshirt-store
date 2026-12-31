import { isUsualSize } from "./sizes"

/** Without accents: what is typed that way is found all the same */
export const plain = (text: string): string =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")

export const wordsOf = (text: string): string[] => text.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/** Said around a colour or a size, but part of no product. "co" is not one: it is also "cổ" */
const FILLERS = new Set(["màu", "mầu", "mau", "size", "sz", "cỡ"])
const BEFORE_SIZE = new Set(["size", "sz", "cỡ"])

/** Whether a product with these words is what was typed. "đỏ" is not "đổi", but "do" is both */
export function searchFor(typed: string): (words: string[]) => boolean {
  const all = wordsOf(typed)
  const terms = all.flatMap((word, i) => {
    if (FILLERS.has(word)) return []
    const bare = plain(word)
    // A size is the whole word, or "M" would find everything that begins with it
    const whole = isUsualSize(word) || BEFORE_SIZE.has(all[i - 1] ?? "")
    return [{ word, whole, read: bare === word ? plain : (w: string) => w }]
  })
  return (words) =>
    terms.every(({ word, whole, read }) => words.some((w) => (whole ? read(w) === word : read(w).startsWith(word))))
}
