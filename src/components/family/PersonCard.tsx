"use client"

import { useRef, useState } from "react"
import { ImagePlus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import type { GroupSlot } from "@tshirt-platform/shared"
import { friendlyError } from "@/lib/errors"
import { useFamily } from "@/lib/family/family.store"
import { garmentFor } from "@/lib/family/place"
import { warningsFor } from "@/lib/family/problems"
import { ACCEPT, readPicture } from "@/lib/family/read-picture"
import type { Family, Person } from "@/lib/family/types"
import { colorProblem, sizeProblem, sizesOf, type GarmentContext } from "@/lib/print/garment"
import { designColors } from "@/lib/product/choice"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { GoneCard } from "./GoneCard"

const FIELD = "inked h-12 w-full min-w-0 bg-white px-2.5 text-base font-semibold"

export function Choice({ label, value, onChange, className, children }: { label: string; value: string; onChange: (v: string) => void; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn("block min-w-0 text-[13px] text-ink-2", className)}>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(FIELD, "text-ink")}>{children}</select>
    </label>
  )
}

interface Props {
  person: Person
  number: number
  family: Family
  garments: GarmentContext[]
  slot: GroupSlot | null
}

/** One person: what they wear, and their picture */
export function PersonCard({ person, number, family, garments, slot }: Props) {
  const { edit, setPicture, remove, dressAll } = useFamily.getState()
  const file = useRef<HTMLInputElement>(null)
  const [reading, setReading] = useState(false)
  const garment = garmentFor(person, garments)
  if (!garment) return <GoneCard person={person} number={number} garments={garments} alone={family.people.length === 1} />
  const { key, picture } = person
  const name = person.name.trim() || t("family.someone", { number })
  const anySize = { ...garment, size: null, variantId: null }
  const named = (value: string, reason: string | null) => (reason ? t("family.person.option", { value, reason }) : value)
  const mixed = number === 1 && family.people.some((p) => p.color !== person.color)

  async function read(chosen: File | undefined) {
    if (!chosen) return
    setReading(true)
    try {
      const read = await readPicture(chosen, chosen.name.replace(/\.[^.]+$/, ""))
      // The person may have been taken out meanwhile
      if (useFamily.getState().family?.people.some((p) => p.key === key)) setPicture(key, read)
      else URL.revokeObjectURL(read.url)
    } catch (e) {
      toast.error(friendlyError(e, t("add.unreadable")))
    } finally {
      setReading(false)
    }
  }

  return (
    <li className="inked bg-white p-3">
      <div className="flex gap-3">
        <button type="button" onClick={() => file.current?.click()} disabled={reading} aria-label={`${name}: ${picture ? t("family.person.changePicture") : t("family.person.addPicture")}`}
          className={cn("grid w-26 shrink-0 place-items-center self-stretch overflow-hidden bg-stage p-1.5 text-sm font-semibold hover:bg-sun", !picture && "border-2 border-dashed border-ink")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {picture ? <img src={picture.url} alt="" className="max-h-24 max-w-full object-contain" /> : <ImagePlus className="size-7" aria-hidden />}
          <span className={cn(picture && "underline underline-offset-4")}>
            {reading ? t("family.person.reading") : picture ? t("family.person.changePicture") : t("family.person.addPicture")}
          </span>
        </button>
        <input ref={file} type="file" accept={ACCEPT} hidden onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ""
        }} />
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
          <div className="col-span-2 flex items-end gap-1">
            <label className="block min-w-0 flex-1 text-[13px] text-ink-2">
              {t("family.person.name")}
              <input value={person.name} maxLength={40} onChange={(e) => edit(key, { name: e.target.value })} className={cn(FIELD, "text-ink")} />
            </label>
            {family.people.length > 1 && (
              <button type="button" aria-label={t("family.person.remove", { name })} onClick={() => remove(key)} className="grid size-12 shrink-0 place-items-center hover:bg-sun">
                <Trash2 className="size-5" aria-hidden />
              </button>
            )}
          </div>
          {garments.length > 1 && (
            <Choice label={t("family.person.product")} value={person.productId} onChange={(productId) => edit(key, { productId })} className="col-span-2">
              {garments.map((g) => <option key={g.productId} value={g.productId}>{g.productTitle}</option>)}
            </Choice>
          )}
          <Choice label={t("family.person.color")} value={garment.color.name} onChange={(color) => edit(key, { color })}>
            {designColors(garment).map((c) => <option key={c.name} value={c.name} disabled={colorProblem(anySize, c) !== null}>{c.name}</option>)}
          </Choice>
          <Choice label={t("family.person.size")} value={person.size ?? ""} onChange={(size) => edit(key, { size: size || null })}>
            <option value="">{t("family.person.pickSize")}</option>
            {sizesOf(garment).map((size) => {
              const problem = sizeProblem(garment, size)
              return <option key={size} value={size} disabled={problem !== null}>{named(size, problem)}</option>
            })}
          </Choice>
        </div>
      </div>
      {mixed && (
        <button type="button" onClick={() => dressAll(person.color)} className="mt-1 h-11 font-semibold underline underline-offset-4">{t("family.person.dressAll")}</button>
      )}
      {slot && warningsFor(person, garment, slot, family.square).map((text) => (
        <p key={text} role="status" className="mt-2 bg-sun px-3 py-2 text-[15px] leading-snug">{text}</p>
      ))}
    </li>
  )
}
