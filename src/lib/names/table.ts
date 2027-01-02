import { normalize } from "@/lib/product/variants"
import { newRow } from "./fields"
import type { NameRow } from "./types"

/** What a column of a list holds */
export type Column = "name" | "number" | "size" | "skip"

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
  const [first = ""] = plain.split("\n")
  const often = (d: string) => first.split(d).length
  const delimiter = plain.includes("\t") ? "\t" : often(";") > often(",") ? ";" : ","
  const rows = cellsOf(plain, delimiter).filter((r) => r.some(Boolean))
  const width = Math.max(0, ...rows.map((r) => r.length))
  return rows.map((r) => [...r, ...Array<string>(width - r.length).fill("")])
}

const bare = (text: string) => normalize(text).replace(/đ/g, "d").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim()

const HEADINGS: [Column, RegExp][] = [
  ["skip", /^(stt|tt|no|so thu tu|#)$/],
  ["size", /^(size|co|co ao|size ao|kich (co|thuoc))$/],
  ["number", /^(so|so ao|so in|so in ao|number)$/],
  ["name", /^(ten|ho ten|ho va ten|ten in|ten in ao|ten tren ao|name)$/],
]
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

export interface ReadList {
  rows: string[][]
  columns: Column[]
}

/** Guesses what each column holds, by its heading or by what is in it. The customer has the last word */
export function guessColumns(table: string[][], sizes: string[]): ReadList {
  const headings = (table[0] ?? []).map(headingOf)
  if (headings.some((h) => h !== null && h !== "skip")) {
    // Of two columns with the same heading the first counts
    return { rows: table.slice(1), columns: headings.map((h, i) => (h && headings.indexOf(h) === i ? h : "skip")) }
  }
  const columns: Column[] = Array<Column>((table[0] ?? []).length).fill("skip")
  const cells = (i: number) => table.map((r) => r[i]).filter(Boolean)
  const most = (i: number, test: (cell: string) => boolean) => cells(i).length > 0 && cells(i).filter(test).length >= cells(i).length * 0.6
  const free = () => columns.flatMap((c, i) => (c === "skip" ? [i] : []))
  const give = (column: Column, i: number | undefined) => {
    if (i !== undefined) columns[i] = column
  }
  give("size", free().find((i) => most(i, (c) => sizeNamed(c, sizes) !== null && !/^\d+$/.test(c))))
  give("name", free().find((i) => most(i, (c) => /\p{L}/u.test(c))))
  const numeric = free().filter((i) => most(i, (c) => /^\d{1,4}$/.test(c)))
  // 1, 2, 3… beside another column of numbers only counts the rows
  const counts = (i: number) => table.every((r, n) => r[i] === String(n + 1))
  give("number", numeric.length > 1 ? (numeric.find((i) => !counts(i)) ?? numeric[1]) : numeric[0])
  return { rows: table, columns }
}

export function rowsFrom({ rows, columns }: ReadList, sizes: string[]): NameRow[] {
  const cell = (row: string[], column: Column) => (columns.includes(column) ? row[columns.indexOf(column)] : "")
  return rows.map((row) => {
    const asked = cell(row, "size")
    const size = asked ? sizeNamed(asked, sizes) : null
    return newRow({ name: cell(row, "name"), number: cell(row, "number"), size, ...(asked && !size ? { unknownSize: asked } : {}) })
  })
}
