"use client"

import type { GarmentColor } from "@tshirt-platform/shared"
import { TemplateArt } from "@/components/product/TemplateArt"
import { useAddToDesign } from "@/hooks/useAddToDesign"
import { useTemplates } from "@/lib/store/templates.store"

/** Ready-made designs, shown on the fabric they will go on */
export default function TemplateList({ fabric }: { fabric: GarmentColor }) {
  const { addReady } = useAddToDesign()
  const templates = useTemplates((s) => s.templates)
  return (
    <div className="flex gap-2 max-lg:-mx-3 max-lg:overflow-x-auto max-lg:px-3 lg:grid lg:grid-cols-2">
      {templates.map((t) => (
        <button key={t.id} type="button" onClick={() => void addReady(t)} className="group w-28 shrink-0 text-left text-[13px] font-semibold lg:w-auto">
          <span
            className="@container mb-1 grid aspect-square place-content-center overflow-hidden px-3 outline-ink transition-[outline] group-hover:outline-[2.5px] *:w-full"
            style={{ backgroundColor: fabric.hex }}
          >
            <TemplateArt template={t} fabric={fabric} />
          </span>
          {t.name}
        </button>
      ))}
    </div>
  )
}
