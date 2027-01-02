"use client"

import { toGarmentMeasurements, type GroupSlot } from "@tshirt-platform/shared"
import { FlatGarment } from "@/components/product/FlatGarment"
import { formatCm } from "@/lib/design/problems"
import { cutOf, garmentFor, printedMm } from "@/lib/family/place"
import type { Family, Person } from "@/lib/family/types"
import { garmentArt } from "@/lib/print/garment-art"
import type { GarmentContext } from "@/lib/print/garment"
import { normalize } from "@/lib/product/variants"
import { t } from "@/lib/texts"

interface Worn {
  person: Person
  garment: GarmentContext
  slot: GroupSlot
  art: ReturnType<typeof garmentArt>
  /** Millimetres of this size per pixel of the picture */
  mm: number
  /** From the top of the picture to the collar, in millimetres */
  collar: number
}

/** The garment in the size this person wears: the print stays as large, the cloth around it does not */
function wornBy(person: Person, garments: GarmentContext[], side: Family["side"], slot: GroupSlot): Worn | null {
  const garment = garmentFor(person, garments)
  if (!garment) return null
  const measures = toGarmentMeasurements(garment.config)
  const art = garmentArt(measures, side)
  const smallest = Math.min(...measures.sizeChart.map((r) => r.chest))
  const chest = measures.sizeChart.find((r) => normalize(r.size) === normalize(person.size ?? ""))?.chest ?? smallest
  const mm = (chest * 5) / art.calibration.bodyWidthPx
  const drop = (side === "front" ? measures.neckDropFrontCm : measures.neckDropBackCm) * 10
  return { person, garment, slot, art, mm, collar: art.calibration.hpsY * mm + drop }
}

function Print({ person, slot, square, worn, unit }: { person: Person; slot: GroupSlot; square: boolean; worn: Worn; unit: (mm: number) => string }) {
  const { picture } = person
  const middle = worn.art.calibration.centerX * worn.mm
  if (!picture) {
    return (
      <div className="absolute border-2 border-dashed" style={{
        left: unit(middle - slot.width_mm / 2), top: unit(worn.collar + slot.top_mm), width: unit(slot.width_mm), height: unit(slot.height_mm),
        borderColor: worn.garment.color.is_dark ? "rgb(255 255 255 / .75)" : "rgb(10 42 34 / .6)",
      }} />
    )
  }
  const cut = cutOf(picture, square)
  const size = printedMm(cut, slot)
  const share = (v: number, of: number) => `${(v / of) * 100}%`
  return (
    <div className="absolute overflow-hidden" style={{ left: unit(middle - size.width / 2), top: unit(worn.collar + size.top), width: unit(size.width), height: unit(size.height) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={picture.url} alt="" className="absolute max-w-none" style={{
        width: share(picture.width, cut.width), height: share(picture.height, cut.height), left: share(-cut.left, cut.width), top: share(-cut.top, cut.height),
      }} />
    </div>
  )
}

interface Props {
  family: Family
  garments: GarmentContext[]
  slots: Map<string, GroupSlot>
}

/** Everyone side by side, all to the same scale and hung from the collar, so that prints that line up are seen to */
export function FamilyStage({ family, garments, slots }: Props) {
  const all = family.people.flatMap((p) => {
    const slot = slots.get(p.productId)
    return slot ? (wornBy(p, garments, family.side, slot) ?? []) : []
  })
  const above = Math.max(0, ...all.map((w) => w.collar))
  const below = Math.max(1, ...all.map((w) => w.art.height * w.mm - w.collar))
  const across = Math.max(0.5, all.reduce((sum, w) => sum + w.art.width * w.mm, 0) / (above + below))
  const unit = (mm: number) => `${((mm / (above + below)) * 100).toFixed(3)}cqh`

  return (
    <section className="@container border-ink bg-stage max-lg:border-b-[2.5px]">
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={t("family.stage")}>
        <ul className="mx-auto flex w-max px-2 pt-3 [--most:34svh] [--least:28svh] lg:px-6 lg:pt-6 lg:[--most:56svh]"
          // The whole group at once where there is room for it
          style={{ ["--stage" as string]: `max(var(--least), min(var(--most), ${(92 / across).toFixed(3)}cqw))` }}>
          {all.map((worn) => {
            const { person, garment, slot, art, mm, collar } = worn
            const size = person.picture && printedMm(cutOf(person.picture, family.square), slot)
            const name = person.name.trim() || t("family.someone", { number: family.people.indexOf(person) + 1 })
            return (
              <li key={person.key} className="text-center">
                <div className="h-(--stage)" style={{ containerType: "size", width: `calc(${((art.width * mm) / (above + below)).toFixed(4)} * var(--stage))` }}>
                  <div role="img" aria-label={t("family.stage.piece", { name, product: garment.productTitle ?? "", color: garment.color.name })} className="relative size-full">
                    <FlatGarment art={art} hex={garment.color.hex} style={{ position: "absolute", left: 0, top: unit(above - collar), width: unit(art.width * mm) }}>
                      <Print person={person} slot={slot} square={family.square} worn={worn} unit={unit} />
                    </FlatGarment>
                    <div className="absolute inset-x-0 border-t-2 border-dashed border-select" style={{ top: unit(above + slot.top_mm) }} />
                  </div>
                </div>
                <p className="mx-auto max-w-40 truncate px-2 font-semibold">{name}</p>
                <p className="px-2 pb-3 text-[13px] leading-snug text-ink-2">
                  {t("family.placed", { top: formatCm(slot.top_mm / 10) })}
                  {size && <span className="block">{t("family.placed.size", { width: formatCm(size.width / 10), height: formatCm(size.height / 10) })}</span>}
                </p>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
