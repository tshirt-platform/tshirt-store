import { parseMarkdown, type Block } from "./blocks"
import type { Inline } from "./inline"

const LONGEST = 160

const wordsOf = (nodes: Inline[]): string =>
  nodes.map((n) => (n.type === "text" || n.type === "code" ? n.text : n.type === "image" ? "" : n.type === "break" ? " " : wordsOf(n.children))).join("")

const firstWords = (blocks: Block[]): string => blocks.map((b) => (b.type === "paragraph" ? wordsOf(b.children).trim() : "")).filter(Boolean).join(" ")

/** The first sentences of a text without its marks, for search results */
export function summaryOf(source: string): string {
  const words = firstWords(parseMarkdown(source)).replace(/\s+/g, " ")
  if (words.length <= LONGEST) return words
  return `${words.slice(0, LONGEST - 1).replace(/\s+\S*$/, "")}…`
}
