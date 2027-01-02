/** What a piece of lettering stands for: everyone gets their own words in its place */
export const FIELDS = ["name", "number"] as const
export type Field = (typeof FIELDS)[number]

/** One piece, as the customer typed it */
export interface NameRow {
  key: string
  name: string
  /** Text, or 07 would become 7 */
  number: string
  size: string | null
  /** A size that came with a list and is not made */
  unknownSize?: string
}

export interface NameList {
  /** What the group is called, such as the class */
  label: string
  /** Names are printed in capitals, whatever was typed */
  capitals: boolean
  rows: NameRow[]
}

/** What is printed for one person; null where nothing is */
export type Words = Record<Field, string | null>
