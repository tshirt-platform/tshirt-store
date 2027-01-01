"use client"

import { useState } from "react"
import { editObject } from "@/hooks/useSelection"
import { isLettering, isText, setStyle, setTextProps, type ObjectInfo } from "@/lib/canvas/objects"
import { isLowContrast } from "@/lib/print/contrast"
import { lazyTexts, t } from "@/lib/texts"
import { cn } from "@/lib/utils"

const INKS = [
  ["ink.white", "#FFFFFF"],
  ["ink.black", "#141414"],
  ["ink.red", "#C8102E"],
  ["ink.orange", "#F26B1D"],
  ["ink.yellow", "#FFC917"],
  ["ink.green", "#00A878"],
  ["ink.blue", "#1D4F91"],
  ["ink.pink", "#FF5FA8"],
] as const

type Part = "fill" | "outline" | "block" | "band"
const PARTS: Record<Part, string> = lazyTexts({ fill: "ink.fill", outline: "ink.outline", block: "ink.block", band: "ink.band" })
const FIRST_CUSTOM = "#141414"

/** Colours of the letters and of what is drawn around them. All but the letters themselves can be left out */
export function InkControl({ object, fabric }: { object: ObjectInfo; fabric: string }) {
  const [chosen, setChosen] = useState<Part>("fill")
  const text = object.text
  if (!text) return null
  const part = text.style ? chosen : "fill"
  const current = (part === "fill" ? text.color : text.style?.[part])?.toUpperCase() ?? ""
  const behind = part === "fill" ? text.style?.band || fabric : fabric
  const carried = part === "fill" && !text.style?.band && Boolean(text.style?.outline)

  const set = (color: string, done = true) =>
    editObject(
      object.id,
      (o) => {
        if (part === "fill") return void (isText(o) && setTextProps(o, { fill: color }))
        if (isLettering(o)) setStyle(o, { [part]: color })
      },
      done
    )

  return (
    <div>
      {text.style && (
        <div role="group" aria-label={t("ink.parts")} className="mb-1 grid grid-cols-4 gap-1">
          {(Object.keys(PARTS) as Part[]).map((value) => (
            <button key={value} type="button" aria-pressed={part === value} onClick={() => setChosen(value)} className="h-9 truncate bg-muted px-0.5 text-[13px] transition-colors hover:bg-sun aria-pressed:bg-ink aria-pressed:text-white">
              {PARTS[value]}
            </button>
          ))}
        </div>
      )}
      <div role="group" aria-label={t("ink.colorOf", { part: PARTS[part].toLowerCase() })} className={cn("grid justify-items-center", part === "fill" ? "grid-cols-9" : "grid-cols-10")}>
        {part !== "fill" && (
          <button type="button" aria-label={t("ink.none")} title={t("ink.none")} aria-pressed={current === ""} onClick={() => set("")} className="group h-11 w-full px-0.5 py-2">
            <span className="inked mx-auto block aspect-square w-full max-w-7 rounded-full bg-[linear-gradient(135deg,#fff_46%,#c8102e_46%_54%,#fff_54%)] group-aria-pressed:shadow-[inset_0_0_0_3px_var(--ink)]" />
          </button>
        )}
        {INKS.map(([key, hex]) => {
          const name = t(key)
          const fades = !carried && isLowContrast(hex, behind)
          const label = fades && part === "fill" ? t("ink.hard", { color: name }) : name
          return (
            <button key={hex} type="button" aria-label={label} title={label} aria-pressed={current === hex} onClick={() => set(hex)} className={cn("group h-11 w-full px-0.5 py-2", fades && part === "fill" && "opacity-35")}>
              <span className="inked mx-auto block aspect-square w-full max-w-7 rounded-full group-aria-pressed:shadow-[inset_0_0_0_3px_#fff]" style={{ backgroundColor: hex }} />
            </button>
          )
        })}
        <label title={t("ink.other")} className="relative h-11 w-full px-0.5 py-2">
          <span className="inked mx-auto block aspect-square w-full max-w-7 rounded-full bg-[conic-gradient(#f33,#fc0,#3c6,#39f,#c3f,#f33)]" aria-hidden />
          <input
            key={part}
            type="color"
            aria-label={t("ink.other")}
            value={current || FIRST_CUSTOM}
            onChange={(e) => set(e.target.value, false)}
            onBlur={() => editObject(object.id, () => {})}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
      </div>
    </div>
  )
}
