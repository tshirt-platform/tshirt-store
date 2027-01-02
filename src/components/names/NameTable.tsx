"use client"

import { useState } from "react"
import { ClipboardPaste, Plus } from "lucide-react"
import type { NamePicture } from "@/hooks/useNamePictures"
import { isBlank, newRow } from "@/lib/names/fields"
import type { RowProblem } from "@/lib/names/problems"
import type { Field, NameList, NameRow } from "@/lib/names/types"
import type { GarmentContext } from "@/lib/print/garment"
import { sellingRules } from "@/lib/site/selling"
import { t } from "@/lib/texts"
import { ImportList } from "./ImportList"
import { NameRowItem } from "./NameRowItem"

export interface ShownRow {
  row: NameRow
  picture: NamePicture | null
  problems: RowProblem[]
}

interface Props {
  list: NameList
  rows: ShownRow[]
  fields: Field[]
  garment: GarmentContext
  count: number
  busy: boolean
  onChange: (change: Partial<NameList>) => void
  children: React.ReactNode
}

const BUTTON = "inked flex min-h-12 flex-1 items-center justify-center gap-2 bg-white px-3 font-semibold hover:bg-sun disabled:opacity-40"

/** Who gets which shirt: pasted from a spreadsheet, or typed */
export function NameTable({ list, rows, fields, garment, count, busy, onChange, children }: Props) {
  const [importing, setImporting] = useState(false)
  const most = sellingRules().maxGroup
  const stopped = rows.filter((r) => r.problems.some((p) => p.stops)).length
  const change = (key: string, change: Partial<NameRow>) => onChange({ rows: list.rows.map((r) => (r.key === key ? { ...r, ...change } : r)) })
  // Excel takes the 0 off a number before it is copied
  const single = fields.includes("number") && list.rows.some((r) => /^\d$/.test(r.number.trim()))

  return (
    <section className="mt-7">
      <h2 className="font-semibold">{t("names.title")}</h2>
      <fieldset disabled={busy} className="min-w-0">
        <div className="mt-2.5 flex flex-wrap gap-2.5">
          <button type="button" className={BUTTON} onClick={() => setImporting(true)}>
            <ClipboardPaste className="size-5" aria-hidden /> {t("names.import")}
          </button>
        </div>
        {importing && (
          <ImportList
            fields={fields}
            garment={garment}
            onClose={() => setImporting(false)}
            onRows={(fresh) => {
              onChange({ rows: [...list.rows.filter((r) => !isBlank(r)), ...fresh] })
              setImporting(false)
            }}
          />
        )}
        <label className="mt-4 block text-[15px]">
          {t("names.label")}
          <input value={list.label} maxLength={60} placeholder={t("names.label.example")} onChange={(e) => onChange({ label: e.target.value })} className="inked mt-1 h-12 w-full bg-white px-3 text-base font-semibold placeholder:font-normal" />
        </label>
        {fields.includes("name") && (
          <label className="mt-3 flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={list.capitals} onChange={(e) => onChange({ capitals: e.target.checked })} className="size-6 shrink-0 accent-ink" />
            {t("names.capitals")}
          </label>
        )}
        {single && <p role="status" className="mt-2 border-l-[5px] border-ink pl-3 text-[15px]">{t("names.zero")}</p>}
        <ol className="mt-3 grid gap-2.5">
          {rows.map((shown, i) => (
            <NameRowItem
              key={shown.row.key}
              no={i + 1}
              shown={shown}
              fields={fields}
              garment={garment}
              onChange={(c) => change(shown.row.key, c)}
              onRemove={() => onChange({ rows: list.rows.filter((r) => r.key !== shown.row.key) })}
            />
          ))}
        </ol>
        <button type="button" disabled={list.rows.length >= most} onClick={() => onChange({ rows: [...list.rows, newRow()] })} className={`${BUTTON} mt-2.5 w-full`}>
          <Plus className="size-5" aria-hidden /> {t("names.add")}
        </button>
        <p role="status" className="mt-2.5 text-[15px] text-ink-2">
          {t("group.cart.count", { count })}
          {stopped > 0 && <strong className="ml-2 text-destructive">{t("names.stopped", { count: stopped })}</strong>}
        </p>
        {count > most && <p role="alert" className="mt-2 font-semibold text-destructive">{t("names.tooMany", { most })}</p>}
        {children}
      </fieldset>
    </section>
  )
}
