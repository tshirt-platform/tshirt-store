"use client"

import { Check, Plus } from "lucide-react"
import { useAddToDesign } from "@/hooks/useAddToDesign"
import { sidesOf, type GarmentContext } from "@/lib/print/garment"
import { nounOf } from "@/lib/print/garment-words"
import { FIELDS } from "@/lib/names/types"
import { useDesignStore } from "@/lib/store/design.store"
import { lazyTexts, t } from "@/lib/texts"

const ADD = lazyTexts({ name: "names.frame.addName", number: "names.frame.addNumber" })

/** Places on the design where every piece gets its own name or number */
export default function NamesPanel({ garment }: { garment: GarmentContext }) {
  const { addNameFrame } = useAddToDesign()
  const objects = useDesignStore((s) => s.objects)
  const side = useDesignStore((s) => s.side)
  const setSide = useDesignStore((s) => s.setSide)
  const there = FIELDS.filter((f) => objects.some((o) => o.fills === f))
  const noun = nounOf(garment.shirtType)
  return (
    <div className="grid gap-2 px-1 text-[15px]">
      <p>{t("names.frame.intro", { noun })}</p>
      {FIELDS.map((field) => (
        <button
          key={field}
          type="button"
          disabled={there.includes(field)}
          onClick={() => void addNameFrame(field)}
          className="inked flex h-12 items-center gap-2 bg-white px-3 font-semibold hover:bg-sun disabled:bg-muted disabled:text-ink-2"
        >
          {there.includes(field) ? <Check className="size-5" aria-hidden /> : <Plus className="size-5" aria-hidden />}
          {ADD[field]}
        </button>
      ))}
      {side === "front" && there.length === 0 && sidesOf(garment).includes("back") && (
        <p className="text-ink-2">
          {t("names.frame.back")}{" "}
          <button type="button" onClick={() => void setSide("back")} className="min-h-11 font-semibold text-ink underline underline-offset-4">{t("names.frame.toBack")}</button>
        </p>
      )}
      {there.length > 0 && <p className="text-ink-2">{t("names.frame.next", { preview: t("editor.preview", { noun }) })}</p>}
    </div>
  )
}
