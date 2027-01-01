"use client"

import { useEffect, useRef } from "react"
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react"
import { editObject, removeObject } from "@/hooks/useSelection"
import { loadDesignFont, offeredFonts, type DesignFont } from "@/lib/canvas/fonts"
import { TEXT_FIELD_ID } from "@/lib/canvas/interaction"
import { isText, setFont, setTextProps, type ObjectInfo } from "@/lib/canvas/objects"
import { t } from "@/lib/texts"

type Props = { object: ObjectInfo }

export function WordsControl({ object }: Props) {
  const content = object.text?.content ?? ""
  const { id } = object
  /** What was typed since the last undo step */
  const typed = useRef<string | null>(null)
  const finish = useRef(() => {
    if (typed.current === null) return
    const empty = !typed.current.trim()
    typed.current = null
    if (empty) removeObject(id)
    else editObject(id, () => {})
  })
  // Pressing the shirt takes this field away without a blur event
  useEffect(() => {
    const done = finish.current
    return () => done()
  }, [])

  return (
    <textarea
      maxLength={300}
      id={TEXT_FIELD_ID}
      aria-label={t("edit.content")}
      rows={2}
      spellCheck={false}
      defaultValue={content}
      onChange={(e) => {
        typed.current = e.target.value
        editObject(id, (o) => isText(o) && setTextProps(o, { text: e.target.value }), false)
      }}
      onBlur={() => finish.current()}
      className="inked block w-full resize-none bg-white px-3 py-2 text-base font-semibold"
    />
  )
}

export function FontControl({ object }: Props) {
  async function pick(font: DesignFont) {
    await loadDesignFont(font.family, font.weight)
    editObject(object.id, (o) => isText(o) && setFont(o, font.family, font.weight))
  }
  return (
    <div role="group" aria-label={t("font.group")} className="grid gap-1 max-lg:-mx-3 max-lg:auto-cols-[4.5rem] max-lg:grid-flow-col max-lg:overflow-x-auto max-lg:px-3 lg:grid-cols-5">
      {offeredFonts(object.text?.family).map((font) => (
        <button
          key={font.family}
          type="button"
          aria-pressed={object.text?.family === font.family}
          onClick={() => void pick(font)}
          className="h-15 overflow-hidden bg-muted text-[11px] leading-tight transition-colors hover:bg-sun aria-pressed:bg-ink aria-pressed:text-white"
        >
          <span className="block overflow-hidden text-xl leading-7 whitespace-nowrap" style={{ fontFamily: `"${font.family}"`, fontWeight: font.weight }} aria-hidden>
            {t("font.sample")}
          </span>
          <span className="line-clamp-2 px-0.5 wrap-anywhere">{font.name}</span>
        </button>
      ))}
    </div>
  )
}

const NEXT_ALIGN: Record<string, "left" | "center" | "right"> = { left: "center", center: "right", right: "left" }
const ALIGN = { left: ["align.left", AlignLeft], center: ["align.center", AlignCenter], right: ["align.right", AlignRight] } as const

export function AlignControl({ object }: Props) {
  const now = object.text?.align === "left" || object.text?.align === "right" ? object.text.align : "center"
  const [key, Icon] = ALIGN[now]
  const name = t(key)
  return (
    <button
      type="button"
      aria-label={t("align.change", { align: name })}
      title={name}
      onClick={() => editObject(object.id, (o) => isText(o) && setTextProps(o, { textAlign: NEXT_ALIGN[now] }))}
      className="grid size-11 place-items-center hover:bg-sun"
    >
      <Icon className="size-5" aria-hidden />
    </button>
  )
}
