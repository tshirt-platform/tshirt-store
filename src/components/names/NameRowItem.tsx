"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { GROUP_TEXT } from "@tshirt-platform/shared"
import { DesignLightbox } from "@/components/cart/DesignLightbox"
import type { Field, NameRow } from "@/lib/names/types"
import { sizeProblem, sizesOf, type GarmentContext } from "@/lib/print/garment"
import { lazyTexts, t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import type { ShownRow } from "./NameTable"

const LABEL = lazyTexts({ name: "names.name", number: "names.number" })
const MOST: Record<Field, number> = { name: GROUP_TEXT.print_name, number: GROUP_TEXT.print_number }
const INPUT = "h-11 w-full min-w-0 border border-ink bg-white px-2 text-base font-semibold"

interface Props {
  no: number
  shown: ShownRow
  fields: Field[]
  garment: GarmentContext
  onChange: (change: Partial<NameRow>) => void
  onRemove: () => void
}

/** One person: the shirt as it will be, and what is on it */
export function NameRowItem({ no, shown: { row, picture, problems }, fields, garment, onChange, onRemove }: Props) {
  const [zoomed, setZoomed] = useState(false)
  const stops = problems.some((p) => p.stops)
  const who = row.name.trim() || row.number.trim() || t("names.row", { number: no })
  return (
    <li className={cn("grid grid-cols-[4rem_minmax(0,1fr)_2.75rem] gap-x-2.5 border-l-[5px] bg-muted py-2 pl-2", stops ? "border-destructive" : "border-line")}>
      <span className="grid content-start gap-1">
        {picture ? (
          <button type="button" aria-label={t("names.view", { name: who })} onClick={() => setZoomed(true)} className="grid gap-1">
            {picture.images.map(({ side, url }) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={side} src={url} alt="" className="aspect-[4/5] w-full bg-stage object-cover" />
            ))}
          </button>
        ) : (
          <span className="grid aspect-[4/5] w-full place-items-center bg-stage font-semibold text-ink-2">{no}</span>
        )}
      </span>
      <div className="grid grid-cols-2 content-start gap-1.5">
        {fields.map((field) => (
          <label key={field} className={cn("text-[13px] text-ink-2", field === "name" && "col-span-2")}>
            {LABEL[field]}
            <input
              value={row[field]}
              // What was pasted may be longer: it is shown, and refused below
              maxLength={Math.max(MOST[field], row[field].length)}
              inputMode={field === "number" ? "numeric" : undefined}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => onChange({ [field]: e.target.value })}
              className={INPUT}
            />
          </label>
        ))}
        <label className={cn("text-[13px] text-ink-2", fields.length === 1 && fields[0] === "name" && "col-span-2")}>
          {t("names.size")}
          <select value={row.size ?? ""} onChange={(e) => onChange({ size: e.target.value || null, unknownSize: undefined })} className={INPUT}>
            <option value="">{t("names.pickSize")}</option>
            {sizesOf(garment).map((size) => {
              const problem = sizeProblem(garment, size)
              return <option key={size} value={size} disabled={problem !== null}>{problem ? t("family.person.option", { value: size, reason: problem }) : size}</option>
            })}
          </select>
        </label>
        {problems.length > 0 && (
          <ul className="col-span-full grid gap-0.5 text-[15px]">
            {problems.map(({ text, stops }) => <li key={text} className={cn("wrap-anywhere", stops && "font-semibold text-destructive")}>{text}</li>)}
          </ul>
        )}
      </div>
      <button type="button" aria-label={t("names.remove", { name: who })} onClick={onRemove} className="grid size-11 place-items-center hover:bg-sun">
        <X className="size-5" aria-hidden />
      </button>
      {zoomed && picture && <DesignLightbox title={who} images={picture.images} open onOpenChange={() => setZoomed(false)} />}
    </li>
  )
}
