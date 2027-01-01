"use client"

import { editObject } from "@/hooks/useSelection"
import { isLettering, setStyle, type ObjectInfo } from "@/lib/canvas/objects"
import type { LetteringStyle } from "@/lib/canvas/lettering-paint"
import { t } from "@/lib/texts"
import { Slider } from "./SizeControls"

const curveName = (v: number) => (v === 0 ? t("style.straight") : v > 0 ? t("style.curveUp", { amount: v }) : t("style.curveDown", { amount: -v }))

/** What makes words look drawn for the shirt: their curve, the room between letters, the wear */
export function StyleControls({ object }: { object: ObjectInfo }) {
  const style = object.text?.style
  if (!style) return <p className="text-[13px] text-ink-2">{t("style.old")}</p>
  const set = (change: Partial<LetteringStyle>, done = false) =>
    editObject(object.id, (o) => isLettering(o) && setStyle(o, change), done)
  return (
    <div className="grid gap-1">
      <Slider label={t("style.curve")} shown={curveName(style.curve)} min={-100} max={100} step={5} value={style.curve} onChange={(curve) => set({ curve })} />
      <Slider label={t("style.spacing")} shown={`${Math.round(style.spacing / 10)}%`} min={0} max={300} step={10} value={style.spacing} onChange={(spacing) => set({ spacing })} />
      <label className="flex min-h-11 items-center justify-between text-[13px] text-ink-2">
        <span>
          <b className="block font-semibold text-ink">{t("style.worn")}</b>
          {t("style.wornNote")}
        </span>
        <input type="checkbox" checked={style.worn} onChange={(e) => set({ worn: e.target.checked }, true)} className="size-5 shrink-0 accent-ink" />
      </label>
    </div>
  )
}
