import type { Entry } from "../define"
import { chrome } from "./chrome"
import { designing } from "./designing"
import { home } from "./home"
import { product } from "./product"
import { shopping } from "./shopping"

/** In the order the admin shows them. A new file of texts is added here and nowhere else */
const GROUPS = [...chrome, ...home, ...product, ...designing, ...shopping] as const

type Group = (typeof GROUPS)[number]
/** Every key with its entry, whichever group it is in */
type Entries = UnionToIntersection<Group["texts"]>
type UnionToIntersection<U> = (U extends unknown ? (u: U) => void : never) extends (all: infer I) => void ? I : never

export type TextKey = Extract<keyof Entries, `${string}.${string}`>
type TextOf<E> = E extends readonly [infer S extends string, string] ? S : E extends string ? E : never

const textOf = (entry: Entry): string => (typeof entry === "string" ? entry : entry[0])

/** Our own text of every key */
export const DEFAULTS = Object.fromEntries(
  GROUPS.flatMap(({ texts }) => Object.entries<Entry>(texts).map(([key, entry]) => [key, textOf(entry)]))
) as { readonly [K in TextKey]: TextOf<Entries[K]> }

export interface CatalogText {
  key: string
  text: string
  place: string
  hint?: string
}

/** For the admin page that lists them all */
export const catalogTexts = (): CatalogText[] =>
  GROUPS.flatMap(({ place, texts }) =>
    Object.entries<Entry>(texts).map(([key, entry]) => ({ key, text: textOf(entry), place, ...(typeof entry === "string" ? {} : { hint: entry[1] }) }))
  )
