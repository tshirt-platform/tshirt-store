"use client"

import { useLayoutEffect, useRef } from "react"
import { useAddToDesign } from "@/hooks/useAddToDesign"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { useTemplates } from "@/lib/store/templates.store"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

/** How far down the print frame the hint sits */
const SHARE_DOWN = 0.42

/** Keeps an element over the print frame while the camera moves */
function useOverFrame(shown: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const canvas = useDesignStore((s) => s.canvas)
  const layout = useDesignStore((s) => s.layout)
  useLayoutEffect(() => {
    if (!shown || !canvas || !layout) return
    const place = () => {
      const [zoom, , , , x, y] = canvas.viewportTransform
      if (!ref.current) return
      ref.current.style.left = `${x + (layout.width * zoom) / 2}px`
      ref.current.style.top = `${y + layout.height * zoom * SHARE_DOWN}px`
    }
    place()
    return canvas.on("after:render", place)
  }, [shown, canvas, layout])
  return ref
}

/** What to do first, inside the print frame. Lets go of the space as soon as something is added */
export default function EmptyHint({ dark, flat }: { dark: boolean; flat: boolean }) {
  const empty = useDesignStore((s) => s.canvas !== null && s.objects.length === 0)
  const side = useDesignStore((s) => s.side)
  const { panel, togglePanel } = useEditorUi()
  const hasTemplates = useTemplates((s) => s.templates.length > 0)
  const { addWords } = useAddToDesign()
  const shown = empty && !panel
  const ref = useOverFrame(shown)
  if (!shown) return null
  return (
    <div ref={ref} className="pointer-events-none absolute z-[5] flex w-max max-w-[92vw] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3">
      <p className={cn("display text-center text-3xl text-balance lg:max-w-md lg:text-4xl", dark ? "text-[#fff]" : "text-shade")}>
        {side === "front" ? t("blank.front") : flat ? t("blank.back") : t("blank.shirtBack")}
      </p>
      <div className="flex gap-2 *:pointer-events-auto">
        <button type="button" onClick={() => void addWords()} className={cn("inked min-h-12 px-5 font-semibold", dark ? "bg-ink text-white" : "border-shade bg-shade text-[#fff]")}>
          {t("blank.addText")}
        </button>
        {hasTemplates && (
          <button type="button" onClick={() => togglePanel("templates")} className="inked min-h-12 bg-white px-5 font-semibold hover:bg-sun">
            {t("blank.template")}
          </button>
        )}
      </div>
    </div>
  )
}
