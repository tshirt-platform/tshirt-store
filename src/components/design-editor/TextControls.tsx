"use client"

import { useEffect, useRef } from "react"
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react"
import { editObject, removeObject } from "@/hooks/useSelection"
import { DESIGN_FONTS, loadDesignFont, type DesignFont } from "@/lib/canvas/fonts"
import { TEXT_FIELD_ID } from "@/lib/canvas/interaction"
import { isText, setFont, setTextProps, type ObjectInfo } from "@/lib/canvas/objects"
import { isLowContrast } from "@/lib/print/contrast"
import { cn } from "@/lib/utils"

const INKS: [string, string][] = [
  ["Trắng", "#FFFFFF"],
  ["Đen", "#141414"],
  ["Đỏ", "#C8102E"],
  ["Cam", "#F26B1D"],
  ["Vàng", "#FFC917"],
  ["Xanh lá", "#00A878"],
  ["Xanh dương", "#1D4F91"],
  ["Hồng", "#FF5FA8"],
]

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
      id={TEXT_FIELD_ID}
      aria-label="Nội dung chữ"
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
    <div role="group" aria-label="Phông chữ" className="grid gap-1 max-lg:-mx-3 max-lg:auto-cols-[4.5rem] max-lg:grid-flow-col max-lg:overflow-x-auto max-lg:px-3 lg:grid-cols-5">
      {DESIGN_FONTS.map((font) => (
        <button
          key={font.family}
          type="button"
          aria-pressed={object.text?.family === font.family}
          onClick={() => void pick(font)}
          className="h-15 bg-muted text-[11px] leading-tight transition-colors hover:bg-sun aria-pressed:bg-ink aria-pressed:text-white"
        >
          <span className="block text-xl leading-7" style={{ fontFamily: `"${font.family}"`, fontWeight: font.weight }} aria-hidden>
            Ấg
          </span>
          {font.label}
        </button>
      ))}
    </div>
  )
}

export function InkControl({ object, fabric }: Props & { fabric: string }) {
  const current = object.text?.color?.toUpperCase()
  const set = (fill: string, done = true) => editObject(object.id, (o) => isText(o) && setTextProps(o, { fill }), done)
  return (
    <div role="group" aria-label="Màu chữ" className="grid grid-cols-9 justify-items-center">
      {INKS.map(([name, hex]) => {
        const fades = isLowContrast(hex, fabric)
        const label = fades ? `${name}, khó đọc trên áo này` : name
        return (
          <button key={hex} type="button" aria-label={label} title={label} aria-pressed={current === hex} onClick={() => set(hex)} className={cn("group h-11 w-full px-0.5 py-2", fades && "opacity-35")}>
            <span className="inked mx-auto block aspect-square w-full max-w-7 rounded-full group-aria-pressed:shadow-[inset_0_0_0_3px_#fff]" style={{ backgroundColor: hex }} />
          </button>
        )
      })}
      <label title="Màu khác" className="relative h-11 w-full px-0.5 py-2">
        <span className="inked mx-auto block aspect-square w-full max-w-7 rounded-full bg-[conic-gradient(#f33,#fc0,#3c6,#39f,#c3f,#f33)]" aria-hidden />
        <input
          type="color"
          aria-label="Màu khác"
          value={object.text?.color ?? "#141414"}
          onChange={(e) => set(e.target.value, false)}
          onBlur={(e) => set(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  )
}

const NEXT_ALIGN: Record<string, "left" | "center" | "right"> = { left: "center", center: "right", right: "left" }
const ALIGN = { left: ["trái", AlignLeft], center: ["giữa", AlignCenter], right: ["phải", AlignRight] } as const

export function AlignControl({ object }: Props) {
  const now = object.text?.align === "left" || object.text?.align === "right" ? object.text.align : "center"
  const [name, Icon] = ALIGN[now]
  return (
    <button
      type="button"
      aria-label={`Căn ${name}, bấm để đổi`}
      title={`Căn ${name}`}
      onClick={() => editObject(object.id, (o) => isText(o) && setTextProps(o, { textAlign: NEXT_ALIGN[now] }))}
      className="grid size-11 place-items-center hover:bg-sun"
    >
      <Icon className="size-5" aria-hidden />
    </button>
  )
}
