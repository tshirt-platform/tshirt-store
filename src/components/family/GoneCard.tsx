"use client"

import { useFamily } from "@/lib/family/family.store"
import type { Person } from "@/lib/family/types"
import type { GarmentContext } from "@/lib/print/garment"
import { t } from "@/lib/texts"
import { Choice } from "./PersonCard"

/** Someone whose garment is not sold any more: they get another one, or leave the group */
export function GoneCard({ person, number, garments, alone }: { person: Person; number: number; garments: GarmentContext[]; alone: boolean }) {
  const { edit, remove } = useFamily.getState()
  const name = person.name.trim() || t("family.someone", { number })
  return (
    <li className="inked grid gap-2 bg-white p-3">
      <p className="font-semibold">{t("family.person.gone", { name })}</p>
      <Choice label={t("family.person.product")} value="" onChange={(productId) => productId && edit(person.key, { productId })}>
        <option value="">{t("family.person.pickProduct")}</option>
        {garments.map((g) => <option key={g.productId} value={g.productId}>{g.productTitle}</option>)}
      </Choice>
      {!alone && (
        <button type="button" onClick={() => remove(person.key)} className="h-11 justify-self-start font-semibold underline underline-offset-4">
          {t("family.person.remove", { name })}
        </button>
      )}
    </li>
  )
}
