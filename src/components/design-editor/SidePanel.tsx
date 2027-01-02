"use client"

import { useEffect, useRef } from "react"
import { X } from "lucide-react"
import { ColorChoices } from "@/components/preview/ColorChoices"
import { useSheetHeight } from "@/hooks/useSheetHeight"
import { colorProblem, type GarmentContext } from "@/lib/print/garment"
import { nounOf } from "@/lib/print/garment-words"
import { designColors } from "@/lib/product/choice"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { lazyTexts, t } from "@/lib/texts"
import AiPictures from "./AiPictures"
import LayerList from "./LayerList"
import NamesPanel from "./NamesPanel"
import TemplateList from "./TemplateList"

const TITLE = lazyTexts({ templates: "panel.templates", ai: "panel.ai", names: "names.panel", layers: "tool.layers", colors: "tool.cloth" })

/** Opens beside the shirt on a desktop and under it on a phone, never over it */
export default function SidePanel({ garment }: { garment: GarmentContext }) {
  const { panel, closePanel } = useEditorUi()
  const setColor = useDesignStore((s) => s.setColor)
  const box = useRef<HTMLElement>(null)
  useSheetHeight(box, panel !== null)

  useEffect(() => {
    if (!panel) return
    const leave = (e: KeyboardEvent) => e.key === "Escape" && closePanel()
    window.addEventListener("keydown", leave)
    return () => window.removeEventListener("keydown", leave)
  }, [panel, closePanel])

  if (!panel) return null
  return (
    <section
      ref={box}
      aria-label={TITLE[panel]}
      className="absolute z-10 flex flex-col bg-white max-lg:inset-x-0 max-lg:bottom-[calc(3.9rem+env(safe-area-inset-bottom))] max-lg:max-h-[46dvh] max-lg:border-t-[2.5px] max-lg:border-ink lg:left-28 lg:top-20 lg:max-h-[calc(100%-12rem)] lg:w-72 lg:inked"
    >
      <div className="flex items-center justify-between pl-4">
        <h2 className="min-w-0 font-semibold wrap-anywhere">{TITLE[panel]}</h2>
        <button type="button" aria-label={t("panel.close")} onClick={closePanel} className="grid size-11 shrink-0 place-items-center hover:bg-sun">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto px-3 pb-3">
        {panel === "templates" && <TemplateList fabric={garment.color} />}
        {panel === "ai" && <AiPictures fabric={garment.color} />}
        {panel === "names" && <NamesPanel garment={garment} />}
        {panel === "layers" && <LayerList />}
        {panel === "colors" && (
          <ColorChoices
            noun={nounOf(garment.shirtType)}
            colors={designColors(garment)}
            selected={garment.color}
            unavailable={(c) => colorProblem(garment, c)}
            onPick={setColor}
            className="grid grid-cols-5 justify-items-center"
          />
        )}
      </div>
    </section>
  )
}
