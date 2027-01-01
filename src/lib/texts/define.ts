/** A text, or a text with a remark for the person who edits it in the admin */
export type Entry = string | readonly [text: string, hint: string]

/** Texts that stand under one heading in the admin. Keys are written in full, so that a search finds where one is used */
export const group = <const T extends Readonly<Record<string, Entry>>>(place: string, texts: T) => ({ place, texts })

const PLACEHOLDER = /\{(\w+)\}/g

/** The names between braces: "Xem cả {count} sản phẩm" has "count" */
export const placeholdersIn = (text: string): string[] => [...new Set([...text.matchAll(PLACEHOLDER)].map(([, name]) => name))]

/** The pieces of a text, placeholders apart from words */
export function piecesOf(text: string): { text?: string; name?: string }[] {
  return text.split(/(\{\w+\})/).filter(Boolean).map((piece) => {
    const name = /^\{(\w+)\}$/.exec(piece)?.[1]
    return name ? { name } : { text: piece }
  })
}
