"use client"

import { editObject } from "@/hooks/useSelection"
import { isLettering, setStyle, type ObjectInfo } from "@/lib/canvas/objects"
import type { LetteringStyle } from "@/lib/canvas/lettering-paint"
import { Slider } from "./SizeControls"

const SNAP = 5
const curveName = (v: number) => (v === 0 ? "Thẳng" : v > 0 ? `Cong lên ${v}` : `Cong xuống ${-v}`)

/** What makes words look drawn for the shirt: their curve, the room between letters, the wear */
export function StyleControls({ object }: { object: ObjectInfo }) {
  const style = object.text?.style
  if (!style) return <p className="text-[13px] text-ink-2">Chữ này được lưu từ bản cũ. Thêm chữ mới để uốn cong, viền hoặc đổ khối.</p>
  const set = (change: Partial<LetteringStyle>, done = false) =>
    editObject(object.id, (o) => isLettering(o) && setStyle(o, change), done)
  return (
    <div className="grid gap-1">
      <Slider label="Uốn" shown={curveName(style.curve)} min={-100} max={100} step={1} value={style.curve} onChange={(v) => set({ curve: Math.abs(v) < SNAP ? 0 : v })} />
      <Slider label="Giãn chữ" shown={`${Math.round(style.spacing / 10)}%`} min={0} max={300} step={10} value={style.spacing} onChange={(spacing) => set({ spacing })} />
      <label className="flex min-h-11 items-center justify-between text-[13px] text-ink-2">
        <span>
          <b className="block font-semibold text-ink">Vết xước kiểu áo cũ</b>
          Được in thật lên áo
        </span>
        <input type="checkbox" checked={style.worn} onChange={(e) => set({ worn: e.target.checked }, true)} className="size-5 accent-ink" />
      </label>
    </div>
  )
}
