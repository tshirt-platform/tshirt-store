"use client"

import { useMemo, useState } from "react"
import type { DesignSide } from "@tshirt-platform/shared"
import { BuyBar } from "@/components/preview/BuyBar"
import { OrderPanel } from "@/components/preview/OrderPanel"
import { useNameList } from "@/hooks/useNameList"
import { pictureKey, useNamePictures } from "@/hooks/useNamePictures"
import { useOrderNames } from "@/hooks/useOrderNames"
import { useQuantityOffer } from "@/hooks/useQuantityOffer"
import type { SideExport } from "@/lib/design/save"
import { filledRows, wordsOf } from "@/lib/names/fields"
import { useNames } from "@/lib/names/names.store"
import { problemsOf } from "@/lib/names/problems"
import type { Field, NameRow } from "@/lib/names/types"
import type { GarmentContext } from "@/lib/print/garment"
import { sellingRules } from "@/lib/site/selling"
import { t } from "@/lib/texts"
import { NameTable, type ShownRow } from "./NameTable"

interface Props {
  garment: GarmentContext
  sides: SideExport[]
  fields: Field[]
  pictureOf: (side: DesignSide) => Promise<Blob>
  onEdit: () => void
}

const NO_ROWS: NameRow[] = []

/** Ordering a design with a name or a number on it: a list of people instead of a size */
export function NamesOrder({ garment, sides, fields, pictureOf, onEdit }: Props) {
  const list = useNameList(garment)
  const [checked, setChecked] = useState("")
  const { done, order } = useOrderNames(garment, sides, fields)
  const filled = useMemo(() => (list ? filledRows(list) : NO_ROWS), [list])
  const capitals = list?.capitals ?? true

  // The price and the discount are those of an order in several sizes
  const ordered = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const { size } of filled) if (size) counts[size] = (counts[size] ?? 0) + 1
    return { ...garment, counts }
  }, [garment, filled])
  const offer = useQuantityOffer(ordered, useNames((s) => s.groupId))

  const words = filled.map((row) => wordsOf(row, fields, capitals))
  const pictures = useNamePictures(sides, garment, words.filter((w) => w.name || w.number))
  const shown: ShownRow[] = (list?.rows ?? NO_ROWS).map((row) => {
    const at = filled.indexOf(row)
    const picture = at < 0 ? null : (pictures.get(pictureKey(words[at], garment)) ?? null)
    return { row, picture, problems: at < 0 ? [] : problemsOf(row, filled, fields, garment, picture?.tooWide ?? []) }
  })

  const most = sellingRules().maxGroup
  const sound = filled.length > 0 && filled.length <= most && !shown.some((s) => s.problems.some((p) => p.stops))
  // With another name the tick is gone: it was for what was looked at then
  const looked = JSON.stringify([garment.color.name, capitals, filled.map((r) => [r.name, r.number, r.size])])
  const ticked = sound && checked === looked

  return (
    <>
      <div inert={done !== null} className="flex-1 lg:overflow-y-auto">
        <OrderPanel
          garment={ordered}
          sides={sides}
          offer={offer}
          onEdit={onEdit}
          names={list && (
            <NameTable list={list} rows={shown} fields={fields} garment={garment} count={filled.length} busy={done !== null} onChange={useNames.getState().change}>
              <label className="mt-5 flex min-h-11 items-start gap-3 font-semibold">
                <input type="checkbox" disabled={!sound || done !== null} checked={ticked} onChange={(e) => setChecked(e.target.checked ? looked : "")} className="mt-0.5 size-6 shrink-0 accent-ink" />
                {t("names.checked")}
              </label>
              <p className="mt-2 text-[15px] text-ink-2">{t("names.noExchange")}</p>
            </NameTable>
          )}
        />
      </div>
      <BuyBar
        garment={ordered}
        sides={sides.length}
        tier={offer.tier}
        working={done !== null}
        names={{ ready: ticked, missing: sound ? t("names.tickFirst") : t("names.unfinished"), done, of: filled.length }}
        onAdd={() => void order(pictureOf)}
      />
    </>
  )
}
