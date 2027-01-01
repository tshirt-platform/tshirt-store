import { Fragment, type ReactNode } from "react"
import { DEFAULTS, type TextKey } from "./catalog"
import { piecesOf, placeholdersIn } from "./define"
import type { NamesOf } from "./index"
import { overrideOf } from "./overrides"

/** A text with something other than words in it, such as a link. A shop's text that dropped one of them is not used */
export function rich<K extends TextKey>(key: K, parts: Record<NamesOf<K>, ReactNode>): ReactNode {
  const all: Record<string, ReactNode> = parts
  const own = overrideOf(key)
  const whole = own !== undefined && Object.keys(all).every((name) => placeholdersIn(own).includes(name))
  return piecesOf(whole ? own : DEFAULTS[key]).map((piece, i) => <Fragment key={i}>{piece.name === undefined ? piece.text : all[piece.name]}</Fragment>)
}
