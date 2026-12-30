"use client"

import type { GarmentColor } from "@tshirt-platform/shared"
import { useAddToDesign } from "@/hooks/useAddToDesign"
import { DESIGN_FONTS } from "@/lib/canvas/fonts"
import { TEMPLATES, type TemplateLine } from "@/lib/canvas/templates"
import { inkOn, isLowContrast } from "@/lib/print/contrast"

function LinePreview({ line, fabric }: { line: TemplateLine; fabric: GarmentColor }) {
  const font = DESIGN_FONTS.find((f) => f.label === line.font)
  const longest = Math.max(...line.text.split("\n").map((l) => l.length))
  return (
    <span
      className="block whitespace-pre text-center leading-none"
      style={{
        fontFamily: `"${font?.family}"`,
        fontWeight: font?.weight,
        color: line.color === "ink" || isLowContrast(line.color, fabric.hex) ? inkOn(fabric).hex : line.color,
        // Close to how it lands on the shirt, in a tile about 120 px wide
        fontSize: Math.min(54, (line.width / 6 / longest) * 1.75),
        rotate: `${line.angle ?? 0}deg`,
      }}
    >
      {line.text}
    </span>
  )
}

/** Ready-made designs, shown on the fabric they will go on */
export default function TemplateList({ fabric }: { fabric: GarmentColor }) {
  const { addReady } = useAddToDesign()
  return (
    <div className="flex gap-2 max-lg:-mx-3 max-lg:overflow-x-auto max-lg:px-3 lg:grid lg:grid-cols-2">
      {TEMPLATES.map((t) => (
        <button key={t.id} type="button" onClick={() => void addReady(t)} className="group w-28 shrink-0 text-left text-[13px] font-semibold lg:w-auto">
          <span className="mb-1 grid aspect-square place-content-center gap-1 overflow-hidden outline-ink transition-[outline] group-hover:outline-[2.5px]" style={{ backgroundColor: fabric.hex }}>
            {t.kind === "picture" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={t.thumb} alt="" className="size-24 object-contain" />
            ) : (
              t.lines.map((line) => <LinePreview key={line.text} line={line} fabric={fabric} />)
            )}
          </span>
          {t.name}
        </button>
      ))}
    </div>
  )
}
