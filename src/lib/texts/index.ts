import { DEFAULTS, type TextKey } from "./catalog"
import { piecesOf } from "./define"
import { overrideOf } from "./overrides"

export type { TextKey } from "./catalog"

/** The placeholders of a text, read from the text itself: a forgotten one is a type error */
type Names<S extends string> = S extends `${string}{${infer Name}}${infer Rest}` ? Name | Names<Rest> : never
export type NamesOf<K extends TextKey> = Names<(typeof DEFAULTS)[K]>
type Values<K extends TextKey> = [NamesOf<K>] extends [never] ? [] : [values: Record<NamesOf<K>, string | number>]

/**
 * An interface text, in the shop's own words where it has any. Works everywhere, but only while something is being
 * drawn or done: called when a module loads it would keep the text of that moment (eslint refuses it).
 * Numbers are written the Vietnamese way, 1.200; give a string for one that should stay as it is.
 */
export function t<K extends TextKey>(key: K, ...[values]: Values<K>): string {
  const text: string = overrideOf(key) ?? DEFAULTS[key]
  if (!values) return text
  const all: Record<string, string | number> = values
  return piecesOf(text)
    .map((piece) => {
      const value = piece.name === undefined ? piece.text : all[piece.name]
      return typeof value === "number" ? value.toLocaleString("vi-VN") : (value ?? "")
    })
    .join("")
}

type Plain = { [K in TextKey]: [NamesOf<K>] extends [never] ? K : never }[TextKey]

/** A table of texts for a module's top level: each is looked up when it is read, not when the module loads */
export function lazyTexts<const T extends Readonly<Record<string, Plain>>>(keys: T): { readonly [P in keyof T]: string } {
  const table = {} as { [P in keyof T]: string }
  for (const name of Object.keys(keys) as (keyof T & string)[]) {
    Object.defineProperty(table, name, { enumerable: true, get: () => t<Plain>(keys[name]) })
  }
  return table
}
