import { normalize } from "@/lib/product/variants"
import { newRow } from "./fields"
import type { NameRow } from "./types"

/** What a column of a list holds */
export type Column = "name" | "number" | "size" | "count" | "skip"

/** So many rows at the top may be a title */
const TITLES = 5

/** The cells of one delimited text. Quotes hold delimiters, line breaks and doubled quotes, as Excel writes them */
function cellsOf(text: string, delimiter: string): string[][] {
  const rows: string[][] = [[]]
  let cell = ""
  let quoted = false
  const end = () => {
    rows[rows.length - 1].push(cell.trim())
    cell = ""
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') cell += text[++i]
      else quoted = false
    } else if (c === '"' && cell === "") quoted = true
    else if (c === delimiter) end()
    else if (c === "\n") {
      end()
      rows.push([])
    } else cell += c
  }
  end()
  return rows
}

/** Cells pasted from a spreadsheet, or a CSV. Rows are made equally long, and empty ones left out */
export function readTable(text: string): string[][] {
  const plain = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").normalize("NFC")
  // A title above the list may have none
  const first = plain.split("\n").slice(0, TITLES + 1)
  const often = (d: string) => first.filter((line) => line.includes(d)).length
  const delimiter = plain.includes("\t") ? "\t" : often(";") > 0 && often(";") >= often(",") ? ";" : ","
  const rows = cellsOf(plain, delimiter).filter((r) => r.some(Boolean))
  const width = Math.max(0, ...rows.map((r) => r.length))
  return rows.map((r) => [...r, ...Array<string>(width - r.length).fill("")])
}

const bare = (text: string) => normalize(text).replace(/đ/g, "d").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim()

/** Without accents "Họ" is also the family name Hồ, and "Cỡ" the teacher Cô Lan: those two are headings only as they stand here */
const HEADINGS: [Column, RegExp][] = [
  ["skip", /^(stt|s t t|s tt|tt|no|so thu tu|so dien thoai|sdt|so dt|ten (lop|doi|truong|nhom)|ten thanh|quan|ho (va )?(ten )?(dem|lot)|(size|co|kich (co|thuoc)) quan.*)$/],
  ["count", /^(so luong|s luong|sl|quantity|qty)( |$)/],
  ["size", /^((size|kich (co|thuoc))( ao .*|( (ao|so|co|dat|mac|nam|nu|cm|\d+|\d?x*[sml]))*)|co( ao| so)?)$/],
  ["number", /^((so|number)( (ao|in|tren|mac|cau thu|lung|sau).*)?|s ao|ao so|jersey (no|number))$/],
  ["name", /^((ten|ho ten|ho va ten|name)( .*)?)$/],
]
/** More of one print than this is a slip, or a telephone number */
const MOST_ALIKE = 50

const headingOf = (cell: string): Column | null => (cell.trim() === "#" ? "skip" : (HEADINGS.find(([, words]) => words.test(bare(cell)))?.[0] ?? null))

/** "2XL" and "xxl" are one size, and so are "size M" and "M" */
function sizeKey(text: string): string {
  const key = bare(text).replace(/^(size|co) /, "").replace(/ /g, "")
  const many = /^(\d)x(l|s)$/.exec(key)
  return many ? "x".repeat(Number(many[1])) + many[2] : key
}

/** The size this product is made in that someone meant */
export const sizeNamed = (text: string, sizes: string[]): string | null =>
  sizes.find((s) => sizeKey(s) === sizeKey(text)) ?? sizes.find((s) => /^\d+$/.test(text.trim()) && /^\d+\b/.exec(s)?.[0] === text.trim()) ?? null

/** A line across the table, above it */
const isTitle = (row: string[]): boolean => {
  const [only = "", ...more] = row.filter(Boolean)
  return row.length > 1 && more.length === 0 && !/^(ten|ho ten|ho va ten|size|so ao)$/.test(bare(only))
}

/** The word for a size, whether this product is made in it or not */
const SIZE_WORD = /(^| )(\d+|\d?x*[sml])( |$)/
const SURE = /^(ten|ten in( ao)?|ho ten|ho va ten)$/

/** A size or a number in a row means that it is a person's, unless it has a heading nobody could mistake */
const isHeading = (row: string[], sizes: string[]): boolean =>
  !isTitle(row) && (row.map(headingOf).filter((h) => h !== null && h !== "size").length > 1 ||
    row.some((c) => SURE.test(bare(c))) ||
    !row.some((c) => c !== "" && (SIZE_WORD.test(bare(c)) || sizeNamed(c, sizes) !== null)))

/** With its accents: without them Tống Sơn is a total too */
const isTotal = (row: string[], sizes: string[]): boolean =>
  /^tổng( cộng| số)?( *:.*| áo| người| số lượng)?$/.test(normalize(row.find(Boolean) ?? "")) && !row.some((c) => c !== "" && sizeNamed(c, sizes) !== null)

export interface ReadList {
  /** The row that was taken for the headings. It is shown, since it may be somebody after all */
  head: string[] | null
  rows: string[][]
  columns: Column[]
}

/** Guesses what each column holds, by its heading or by what is in it. The customer has the last word */
export function guessColumns(table: string[][], sizes: string[]): ReadList {
  // A title may stand above the headings
  const headed = table.slice(0, TITLES).map((row) => row.map(headingOf))
  const known = headed.map((row, i) => (isHeading(table[i], sizes) ? new Set(row.filter((h) => h !== null && h !== "skip")).size : 0))
  const best = Math.max(0, ...known)
  // One word alone may be somebody's name: it only counts where headings are expected, right below the title
  const at = best > 1 ? known.indexOf(best) : known.findIndex((n, i) => n === 1 && table.slice(0, i).every(isTitle))
  const headings = headed[at] ?? []
  const rows = table.slice(at + 1).filter((row) => !isTotal(row, sizes))
  // Of two columns with the same heading the first counts; a mere "Số" beside "Số áo" is that of the row
  const named = (table[at] ?? []).map(bare)
  if (named.includes("so ao")) headings.forEach((h, i) => h === "number" && named[i] === "so" && (headings[i] = "skip"))
  const columns = (table[0] ?? []).map((_, i): Column => (headings[i] && headings.indexOf(headings[i]) === i ? headings[i] : "skip"))
  const cells = (i: number) => rows.map((r) => r[i]).filter(Boolean)
  const most = (i: number, test: (cell: string) => boolean) => cells(i).length > 0 && cells(i).filter(test).length >= cells(i).length * 0.6
  // Columns with a heading nobody knows are judged by what is in them
  const free = () => columns.flatMap((c, i) => (c === "skip" && !headings[i] ? [i] : []))
  const give = (column: Column, i: number | undefined) => {
    if (i !== undefined && !columns.includes(column)) columns[i] = column
  }
  give("size", free().find((i) => most(i, (c) => sizeNamed(c, sizes) !== null && !/^\d+$/.test(c))))
  give("name", free().find((i) => most(i, (c) => /\p{L}/u.test(c))))
  const numeric = free().filter((i) => most(i, (c) => /^\d{1,4}$/.test(c)))
  // 1, 2, 3… in front of a list only counts the rows
  const counts = (i: number) => {
    const list = /^\d+$/.test(rows[0]?.[i] ?? "") ? rows : rows.slice(1)
    // A part of a longer list may begin anywhere
    const from = i === 0 ? Number(list[0]?.[i]) : 1
    return list.length > 1 && list.every((r, n) => /^\d+$/.test(r[i]) && Number(r[i]) === from + n)
  }
  // Numbers under a heading nobody knows are a year or a telephone number
  if (at < 0) give("number", numeric.find((i) => !counts(i)) ?? numeric.find((i) => i > 0))
  return { head: table[at] ?? null, rows, columns }
}

export function rowsFrom({ rows, columns }: Omit<ReadList, "head">, sizes: string[]): NameRow[] {
  const cell = (row: string[], column: Column) => (columns.includes(column) ? row[columns.indexOf(column)] : "")
  return rows.flatMap((row) => {
    const asked = cell(row, "size")
    const size = asked ? sizeNamed(asked, sizes) : null
    const pieces = Math.min(MOST_ALIKE, /^\d/.test(cell(row, "count")) ? Number.parseInt(cell(row, "count"), 10) : 1)
    return Array.from({ length: pieces }, () =>
      newRow({ name: cell(row, "name"), number: cell(row, "number"), size, ...(asked && !size ? { unknownSize: asked } : {}) }))
  })
}
