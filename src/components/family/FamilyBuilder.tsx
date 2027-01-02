"use client"

import Link from "next/link"
import { Plus } from "lucide-react"
import { firstNames, useOpenFamily } from "@/hooks/useOpenFamily"
import { newFamily, useFamily } from "@/lib/family/family.store"
import { groupSides, slotsFor } from "@/lib/family/place"
import type { GarmentContext } from "@/lib/print/garment"
import { sellingRules } from "@/lib/site/selling"
import { t } from "@/lib/texts"
import { FamilyOrder } from "./FamilyOrder"
import { FamilySettings } from "./FamilySettings"
import { FamilyStage } from "./FamilyStage"
import { PersonCard } from "./PersonCard"

interface Props {
  garments: GarmentContext[]
  first: GarmentContext
  /** A group in the cart that is being changed */
  editId: string | null
}

/** Puts a group together in which everyone has a picture of their own, all printed in the same place */
export function FamilyBuilder({ garments, first, editId }: Props) {
  const state = useOpenFamily(garments, first, editId)
  const family = useFamily((s) => s.family)
  const ordering = useFamily((s) => s.ordering)
  const { add, start, close } = useFamily.getState()

  if (state === "gone" || state === "unreachable") {
    return (
      <div className="px-4 py-16 text-center">
        <p className="mb-4 text-lg font-semibold">{state === "gone" ? t("family.gone") : t("family.unreachable")}</p>
        <Link href="/cart" className="inline-flex h-12 items-center font-semibold underline underline-offset-4">{t("family.toCart")}</Link>
      </div>
    )
  }
  if (!family) return <p role="status" className="px-4 py-24 text-center text-lg font-semibold">{t("family.opening")}</p>

  const slots = slotsFor(family, garments)
  const offSide = garments.some((g) => family.people.some((p) => p.productId === g.productId) && !groupSides(g).includes(family.side))
  const { maxGroup } = sellingRules()

  return (
    <div className="lg:grid lg:grid-cols-[1.35fr_1fr] lg:border-b-[2.5px] lg:border-ink">
      <div className="min-w-0 bg-stage lg:border-r-[2.5px] lg:border-ink">
        <div className="lg:sticky lg:top-16">
          {slots ? <FamilyStage family={family} garments={garments} slots={slots} /> : (
            <p role="alert" className="bg-sun px-4 py-6 text-lg font-semibold">{offSide ? t("family.error.side") : t("family.error.apart")}</p>
          )}
        </div>
      </div>
      <div className="grid min-w-0 content-start gap-6 px-4 pt-6 lg:px-8 lg:pt-8">
        <div>
          <h1 className="display text-5xl lg:text-6xl">{t("family.title")}</h1>
          <p className="mt-3 text-[17px] leading-relaxed">{t("family.intro")}</p>
        </div>
        <div inert={ordering} className="grid min-w-0 content-start gap-6">
        <ul className="grid gap-4">
          {family.people.map((person, i) => (
            <PersonCard key={person.key} person={person} number={i + 1} family={family} garments={garments} slot={slots?.get(person.productId) ?? null} />
          ))}
        </ul>
        {family.people.length < maxGroup ? (
          <button type="button" onClick={() => add([""])} className="inked flex h-13 items-center justify-center gap-2 bg-white font-semibold hover:bg-sun">
            <Plus className="size-5" aria-hidden /> {t("family.add")}
          </button>
        ) : <p role="status">{t("family.full", { most: maxGroup })}</p>}
        <FamilySettings family={family} garments={garments} />
        {!editId && (
          <button type="button" className="h-11 justify-self-start font-semibold underline underline-offset-4" onClick={() => {
            if (!window.confirm(t("family.again.ask"))) return
            close()
            start(garments, newFamily(first, firstNames()))
          }}>
            {t("family.again")}
          </button>
        )}
        </div>
        <FamilyOrder family={family} garments={garments} slots={slots} editing={editId !== null} />
      </div>
    </div>
  )
}
