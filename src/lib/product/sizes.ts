import { normalize, type VariantChoice } from "./variants"

const USUAL = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "XXXL", "4XL", "5XL"]

/** Letters that are a size and nothing else, as in "áo M" */
export const isUsualSize = (word: string): boolean => USUAL.includes(word.toUpperCase())

const rank = (size: string) => USUAL.indexOf(size.trim().toUpperCase()) + 1 || 99

/** From small to large; what has no known place comes last, by number and then by name */
export const bySize = (a: string, b: string): number => rank(a) - rank(b) || a.localeCompare(b, "vi", { numeric: true })

/** Of the sizes on offer, those at least one variant comes in, from small to large */
export function madeSizes(offered: string[], variants: VariantChoice[]): string[] {
  if (variants.length === 0 || variants.some((v) => v.size === null)) return offered
  const made = offered.filter((s) => variants.some((v) => normalize(v.size ?? "") === normalize(s)))
  return (made.length > 0 ? made : offered).toSorted(bySize)
}

/** Whether "from this to that" says anything: names such as "Nhỏ" and "Vừa" have no order we know */
export const inOrder = (sizes: string[]): boolean => sizes.every(isUsualSize) || sizes.every((s) => /^\d/.test(s))
