"use client"

import { editObject } from "@/hooks/useSelection"
import { setAngle, setWidthCm, type ObjectInfo } from "@/lib/canvas/objects"
import { formatCm } from "@/lib/design/problems"
import { useDesignStore } from "@/lib/store/design.store"
import { t } from "@/lib/texts"

interface SliderProps {
  label: string
  shown: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}

/** One undo step for a whole drag */
export function Slider({ label, shown, value, onChange, ...range }: SliderProps) {
  const finish = () => {
    // One undo step for the whole drag, not one per pixel
    const { selectedId } = useDesignStore.getState()
    if (selectedId !== null) editObject(selectedId, () => {})
  }
  return (
    <label className="block text-[13px] text-ink-2">
      <span className="flex justify-between gap-2">
        {label} <b className="font-semibold tabular-nums text-ink">{shown}</b>
      </span>
      <input
        type="range"
        aria-valuetext={shown}
        className="design-slider"
        value={value}
        {...range}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={finish}
        onKeyUp={finish}
        onBlur={finish}
      />
    </label>
  )
}

export function SizeControl({ object, max }: { object: ObjectInfo; max: number }) {
  return (
    <Slider
      label={t("edit.width")}
      shown={`${formatCm(object.widthCm)} cm`}
      min={Math.min(1, max / 4)}
      max={max}
      step={0.1}
      value={Math.min(max, object.widthCm)}
      onChange={(v) => editObject(object.id, (o, layout) => setWidthCm(o, v, layout), false)}
    />
  )
}

export function AngleControl({ object }: { object: ObjectInfo }) {
  return (
    <Slider
      label={t("edit.angle")}
      shown={`${object.angle}°`}
      min={-180}
      max={180}
      step={1}
      value={object.angle}
      onChange={(v) => editObject(object.id, (o) => setAngle(o, v), false)}
    />
  )
}
