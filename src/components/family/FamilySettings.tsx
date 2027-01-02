"use client"

import { SIDE_LABEL } from "@/lib/design/preview-views"
import { useFamily } from "@/lib/family/family.store"
import { groupSides, MIN_SCALE } from "@/lib/family/place"
import type { Family } from "@/lib/family/types"
import type { GarmentContext } from "@/lib/print/garment"
import { t } from "@/lib/texts"

/** What counts for everyone at once: no single picture can be moved, or they would not line up */
export function FamilySettings({ family, garments }: { family: Family; garments: GarmentContext[] }) {
  const { change } = useFamily.getState()
  const percent = t("family.size.share", { percent: Math.round(family.scale * 100) })
  const worn = garments.filter((g) => family.people.some((p) => p.productId === g.productId))
  const sides = (["front", "back"] as const).filter((side) => side === family.side || worn.every((g) => groupSides(g).includes(side)))
  return (
    <div className="grid gap-4">
      <label className="block text-[13px] text-ink-2">
        {t("family.label")}
        <input value={family.label} maxLength={60} placeholder={t("family.label.example")} onChange={(e) => change({ label: e.target.value })} className="inked h-12 w-full bg-white px-2.5 text-base font-semibold text-ink placeholder:font-normal placeholder:text-ink-2" />
      </label>
      {sides.length > 1 && (
        <div role="group" aria-label={t("family.side")} className="flex items-center gap-3">
          <span className="font-semibold">{t("family.side")}</span>
          <div className="inked flex flex-1 bg-white">
            {sides.map((side) => (
              <button key={side} type="button" aria-pressed={side === family.side} onClick={() => change({ side })} className="h-12 flex-1 px-2 font-semibold hover:bg-sun aria-pressed:bg-ink aria-pressed:text-white">
                {SIDE_LABEL[side]}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="block font-semibold">
        <span className="flex justify-between gap-2">{t("family.size")} <b className="tabular-nums">{percent}</b></span>
        <input type="range" className="design-slider" aria-valuetext={percent} min={MIN_SCALE} max={1} step={0.01} value={family.scale} onChange={(e) => change({ scale: Number(e.target.value) })} />
      </label>
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input type="checkbox" checked={family.square} onChange={(e) => change({ square: e.target.checked })} className="size-6 shrink-0 accent-ink" />
        {t("family.square")}
      </label>
    </div>
  )
}
