"use client"

import { useRef, useState } from "react"
import { FileUp } from "lucide-react"
import { friendlyError } from "@/lib/errors"
import { readListFile } from "@/lib/names/read-file"
import { guessColumns, readTable, rowsFrom, type Column, type ReadList } from "@/lib/names/table"
import type { Field, NameRow } from "@/lib/names/types"
import { sizesOf, type GarmentContext } from "@/lib/print/garment"
import { lazyTexts, t } from "@/lib/texts"

const COLUMN = lazyTexts({ name: "names.name", number: "names.number", size: "names.size", count: "names.column.count", skip: "names.column.skip" })
/** Rows shown while the columns are checked */
const SAMPLES = 3

interface Props {
  fields: Field[]
  garment: GarmentContext
  onRows: (rows: NameRow[]) => void
  onClose: () => void
}

/** Takes a list out of a spreadsheet: pasted, or as a CSV file. What the columns hold is guessed, then shown to be corrected */
export function ImportList({ fields, garment, onRows, onClose }: Props) {
  const file = useRef<HTMLInputElement>(null)
  const [read, setRead] = useState<ReadList | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const sizes = sizesOf(garment)

  function take(text: string) {
    const table = readTable(text)
    const list = guessColumns(table, sizes)
    setProblem(table.length === 0 || list.rows.length === 0 ? t("names.import.empty") : null)
    setRead(list.rows.length > 0 ? list : null)
  }

  // A column has one meaning, and each meaning one column
  const mean = (at: number, column: Column) =>
    setRead((now) => now && { ...now, columns: now.columns.map((c, i) => (i === at ? column : c === column ? "skip" : c)) })

  const offered: Column[] = [...fields, "size", "count", "skip"]
  const rows = read ? rowsFrom(read, sizes) : []
  const usable = read?.columns.some((c) => c !== "skip")
  return (
    <div className="inked mt-3 grid gap-3 bg-white p-3">
      <label className="text-[15px]">
        {t("names.import.paste")}
        <textarea
          rows={4}
          autoFocus
          spellCheck={false}
          placeholder={t("names.import.example")}
          onChange={(e) => take(e.target.value)}
          className="mt-1 block w-full resize-y border border-ink bg-white px-2 py-1.5 font-mono text-base whitespace-pre"
        />
      </label>
      <button type="button" onClick={() => file.current?.click()} className="flex min-h-11 items-center gap-2 justify-self-start font-semibold underline underline-offset-4">
        <FileUp className="size-5" aria-hidden /> {t("names.import.file")}
      </button>
      <input
        ref={file}
        type="file"
        accept=".csv,.txt,.tsv,.xlsx,.xls"
        aria-label={t("names.import.file")}
        className="hidden"
        onChange={(e) => {
          const chosen = e.target.files?.[0]
          e.target.value = ""
          if (chosen) readListFile(chosen).then(take, (why) => setProblem(friendlyError(why, t("names.file.encoding"))))
        }}
      />
      {problem && <p role="alert" className="font-semibold text-destructive">{problem}</p>}
      {read && (
        <>
          <p className="text-[15px]">{t("names.import.columns")}</p>
          {read.head && (
            <p className="bg-stage px-3 py-2 text-[15px]">
              {t("names.import.head", { row: read.head.filter(Boolean).join(" | ") })}{" "}
              <button type="button" onClick={() => setRead((now) => now?.head ? { ...now, head: null, rows: [now.head, ...now.rows] } : now)} className="min-h-11 font-semibold underline underline-offset-4">
                {t("names.import.headIsPerson")}
              </button>
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <thead>
                <tr>
                  {read.columns.map((column, i) => (
                    <th key={i} className="min-w-28 p-1">
                      <select aria-label={t("names.import.column", { number: i + 1 })} value={offered.includes(column) ? column : "skip"} onChange={(e) => mean(i, offered.find((c) => c === e.target.value) ?? "skip")} className="h-11 w-full border border-ink bg-white px-1 font-semibold">
                        {offered.map((c) => <option key={c} value={c}>{COLUMN[c]}</option>)}
                      </select>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {read.rows.slice(0, SAMPLES).map((row, r) => (
                  <tr key={r} className="border-t border-line">{row.map((cell, i) => <td key={i} className="max-w-44 truncate p-1.5">{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <div className="flex gap-2.5">
        <button type="button" disabled={!usable || rows.length === 0} onClick={() => onRows(rows)} className="min-h-12 flex-1 bg-ink px-3 font-semibold text-white disabled:bg-ink-2">
          {read ? t("names.import.take", { count: rows.length }) : t("names.import.takeNone")}
        </button>
        <button type="button" onClick={onClose} className="inked min-h-12 bg-white px-4 font-semibold hover:bg-sun">{t("names.import.close")}</button>
      </div>
    </div>
  )
}
