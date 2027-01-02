import { tidyText } from "@tshirt-platform/shared"
import { FIELDS, type Field, type NameList, type NameRow, type Words } from "./types"

interface Scene {
  objects?: { fills?: unknown; visible?: boolean }[]
}

export const isField = (v: unknown): v is Field => FIELDS.some((f) => f === v)

/** What of a saved side is different for everyone. Something hidden is not printed, so it does not count */
export function fieldsIn(json: string | null): Field[] {
  if (!json) return []
  try {
    const { objects = [] } = JSON.parse(json) as Scene
    return FIELDS.filter((f) => objects.some((o) => isField(o.fills) && o.fills === f && o.visible !== false))
  } catch {
    return []
  }
}

export const fieldsOf = (sides: { json: string }[]): Field[] => FIELDS.filter((f) => sides.some((s) => fieldsIn(s.json).includes(f)))

/** The words of one person, as they are printed. What the design has no place for is left out */
export function wordsOf(row: Pick<NameRow, "name" | "number">, fields: Field[], capitals: boolean): Words {
  const name = tidyText(row.name)
  return {
    name: (fields.includes("name") && (capitals ? name.toLocaleUpperCase("vi") : name)) || null,
    number: (fields.includes("number") && tidyText(row.number)) || null,
  }
}

export const newRow = (props: Partial<Omit<NameRow, "key">> = {}): NameRow => ({ key: crypto.randomUUID(), name: "", number: "", size: null, ...props })

/** A row nobody typed anything into does not count */
export const isBlank = ({ name, number, size }: NameRow): boolean => !name.trim() && !number.trim() && !size

export const filledRows = (list: NameList): NameRow[] => list.rows.filter((r) => !isBlank(r))
