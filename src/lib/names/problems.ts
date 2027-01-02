import { GROUP_TEXT, tidyText } from "@tshirt-platform/shared"
import { isSizeAvailable, type GarmentContext } from "@/lib/print/garment"
import { t } from "@/lib/texts"
import type { Field, NameRow } from "./types"

/** Letters all our fonts have. For anything else the browser would quietly take another font */
const PRINTABLE = /^[A-Za-z0-9ÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúýĂăĐđĨĩŨũƠơƯưẠ-ỹ .,'"’&()/!?:#+*@_-]*$/u
/** "NguyÔn": a capital with an accent between small letters comes from a list in one of the fonts from before Unicode */
const OLD_FONT = /\p{Ll}(?![A-Z])\p{Lu}/u

export interface RowProblem {
  text: string
  /** Has to be solved before ordering */
  stops: boolean
}

/** Signs that cannot be printed, each once */
const strange = (text: string): string => [...new Set([...text].filter((c) => !PRINTABLE.test(c)))].slice(0, 5).join(" ")

/** What is wrong with one row among the others. `tooLong`: it does not fit even when set smaller */
export function problemsOf(row: NameRow, rows: NameRow[], fields: Field[], garment: GarmentContext, tooLong: Field[]): RowProblem[] {
  const [name, number] = [tidyText(row.name), tidyText(row.number)]
  const wanted = { name, number }
  const stop = (text: string): RowProblem => ({ text, stops: true })
  const warn = (text: string): RowProblem => ({ text, stops: false })
  const problems: RowProblem[] = []

  if (!row.size) problems.push(stop(row.unknownSize ? t("names.problem.unknownSize", { size: row.unknownSize }) : t("names.problem.size")))
  else if (!isSizeAvailable(garment, row.size)) problems.push(stop(t("names.problem.soldOut", { size: row.size })))

  for (const field of fields) {
    const text = wanted[field]
    if (!text) continue
    if ([...text].length > GROUP_TEXT[field === "name" ? "print_name" : "print_number"]) problems.push(stop(t("names.problem.long", { text })))
    else if (strange(text)) problems.push(stop(t("names.problem.signs", { signs: strange(text) })))
    else if (OLD_FONT.test(text)) problems.push(stop(t("names.problem.font", { text })))
    else if (tooLong.includes(field)) problems.push(stop(t("names.problem.wide", { text })))
  }
  const missing = fields.filter((f) => !wanted[f])
  if (missing.length === fields.length) problems.push(stop(t("names.problem.nothing")))
  else if (missing.length > 0) problems.push(warn(missing[0] === "name" ? t("names.problem.noName") : t("names.problem.noNumber")))

  if (fields.includes("name") && name && rows.some((r) => r.key !== row.key && tidyText(r.name).toLocaleLowerCase("vi") === name.toLocaleLowerCase("vi"))) problems.push(warn(t("names.problem.twiceName", { name })))
  if (fields.includes("number") && number && rows.some((r) => r.key !== row.key && tidyText(r.number) === number)) problems.push(warn(t("names.problem.twice", { number })))
  return problems
}
