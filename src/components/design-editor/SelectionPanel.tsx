"use client"

import { useRef, useState } from "react"
import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react"
import { duplicateObject, removeObject, selectObject, stackObject } from "@/hooks/useSelection"
import { useSheetHeight } from "@/hooks/useSheetHeight"
import type { ObjectInfo } from "@/lib/canvas/objects"
import { formatCm } from "@/lib/design/problems"
import { useDesignStore } from "@/lib/store/design.store"
import { cn } from "@/lib/utils"
import { DrawnImage } from "./DrawnImage"
import { AngleControl, SizeControl } from "./SizeControls"
import { InkControl } from "./InkControl"
import { StyleControls } from "./StyleControls"
import { AlignControl, FontControl, WordsControl } from "./TextControls"

type Tab = "words" | "font" | "ink" | "style" | "size" | "more"
const TEXT_TABS: [Tab, string][] = [["words", "Chữ"], ["font", "Phông"], ["ink", "Màu"], ["style", "Kiểu"], ["size", "Cỡ"], ["more", "Khác"]]
const IMAGE_TABS: [Tab, string][] = [["size", "Cỡ"], ["more", "Khác"]]
const ACTION = "grid size-11 place-items-center hover:bg-sun"

function sharpness({ sharpCm }: ObjectInfo, printWidthCm: number): string {
  if (sharpCm === null) return "Ảnh vector, cỡ nào cũng nét"
  return sharpCm >= printWidthCm ? "Nét ở mọi cỡ trong vùng in" : `In nét đến ${formatCm(sharpCm)} cm ngang`
}

/** Controls for the selected thing. All at once on a desktop, one tab at a time on a phone */
export default function SelectionPanel({ object }: { object: ObjectInfo }) {
  const layout = useDesignStore((s) => s.layout)
  const fabric = useDesignStore((s) => s.garment?.color.hex ?? "#ffffff")
  const moving = useDesignStore((s) => s.moving)
  const tabs = object.text ? TEXT_TABS : IMAGE_TABS
  const [tab, setTab] = useState<Tab>(tabs[0][0])
  const box = useRef<HTMLElement>(null)
  useSheetHeight(box, true)
  const printWidthCm = layout ? layout.area.widthMm / 10 : object.widthCm
  const pane = (name: Tab) => cn("max-lg:min-h-22 max-lg:content-center max-lg:py-2 lg:pt-3", tab === name ? "grid" : "max-lg:hidden")

  return (
    <section
      ref={box}
      aria-label={`Chỉnh ${object.label}`}
      className={cn(
        "absolute z-10 bg-white px-3 pb-3 max-lg:inset-x-0 max-lg:bottom-0 max-lg:border-t-[2.5px] max-lg:border-ink max-lg:pb-[env(safe-area-inset-bottom)] lg:right-4 lg:top-20 lg:max-h-[calc(100dvh-10rem)] lg:w-76 lg:overflow-y-auto lg:inked lg:transition-opacity",
        moving && "lg:opacity-40"
      )}
    >
      <div role="group" aria-label="Phần cần chỉnh" className="-mx-3 flex border-b border-line lg:hidden">
        {tabs.map(([name, label]) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className="h-12 flex-1 text-sm font-semibold text-ink-2 aria-pressed:text-ink aria-pressed:shadow-[inset_0_-3px_0_var(--ink)]"
          >
            {label}
          </button>
        ))}
        <button type="button" onClick={() => selectObject(null)} className="h-12 flex-1 text-sm font-semibold text-select">
          Xong
        </button>
      </div>

      {object.text ? (
        <>
          <div className={pane("words")}><WordsControl object={object} /></div>
          <div className={pane("font")}><FontControl object={object} /></div>
          <div className={pane("ink")}><InkControl key={object.id} object={object} fabric={fabric} /></div>
          <div className={pane("style")}><StyleControls object={object} /></div>
        </>
      ) : (
        <p className="flex items-center gap-3 pt-3 max-lg:hidden">
          {object.src && object.drawn && <DrawnImage src={object.src} className="size-12 bg-stage" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {object.src && !object.drawn && <img src={object.src} alt="" className="size-12 bg-stage object-contain" />}
          <span className="min-w-0">
            <strong className="block truncate font-semibold">{object.label}</strong>
            {object.kind === "image" && <span className="block text-[13px] text-ink-2">{sharpness(object, printWidthCm)}</span>}
          </span>
        </p>
      )}
      <div className={pane("size")}><SizeControl object={object} max={printWidthCm} /></div>
      <div className={pane("more")}>
        <AngleControl object={object} />
        <div className="-mx-2 flex justify-between">
          {object.text && <AlignControl object={object} />}
          <button type="button" className={ACTION} aria-label="Đưa lên trên" title="Đưa lên trên" onClick={() => stackObject(object.id, 1)}><ArrowUp className="size-5" aria-hidden /></button>
          <button type="button" className={ACTION} aria-label="Đưa xuống dưới" title="Đưa xuống dưới" onClick={() => stackObject(object.id, -1)}><ArrowDown className="size-5" aria-hidden /></button>
          <button type="button" className={ACTION} aria-label="Nhân đôi" title="Nhân đôi (Ctrl+D)" onClick={() => void duplicateObject(object.id)}><Copy className="size-5" aria-hidden /></button>
          <button type="button" className={cn(ACTION, "text-destructive")} aria-label="Xóa" title="Xóa (Delete)" onClick={() => removeObject(object.id)}><Trash2 className="size-5" aria-hidden /></button>
        </div>
      </div>
    </section>
  )
}
