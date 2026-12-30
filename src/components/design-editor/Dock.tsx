"use client"

import { Shirt } from "lucide-react"
import { ColorChoices } from "@/components/preview/ColorChoices"
import { SIDE_LABEL, SIDES } from "@/lib/design/preview-views"
import { sideHasContent } from "@/lib/design/save"
import { isColorAvailable, type GarmentContext } from "@/lib/print/garment"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { cn } from "@/lib/utils"

/** Which side is in view, and the fabric */
export default function Dock({ garment, hidden }: { garment: GarmentContext; hidden: boolean }) {
  const { side, setSide, setColor, objects, frontJson, backJson } = useDesignStore()
  const { wholeShirt, toggleWholeShirt } = useEditorUi()
  const printed = {
    front: side === "front" ? objects.length > 0 : sideHasContent(frontJson),
    back: side === "back" ? objects.length > 0 : sideHasContent(backJson),
  }
  return (
    <div
      className={cn(
        "absolute z-10 flex items-center justify-between max-lg:inset-x-3 max-lg:bottom-[calc(4.6rem+env(safe-area-inset-bottom))] lg:bottom-5 lg:left-1/2 lg:-translate-x-1/2 lg:bg-white lg:inked",
        hidden && "max-lg:hidden"
      )}
    >
      <div role="group" aria-label="Mặt áo" className="flex bg-white max-lg:inked">
        {SIDES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={side === s}
            onClick={() => void setSide(s)}
            className="flex h-12 items-center gap-2 px-5 font-semibold whitespace-nowrap transition-colors hover:bg-sun aria-pressed:bg-ink aria-pressed:text-white"
          >
            {SIDE_LABEL[s].replace("Mặt t", "T").replace("Mặt s", "S")}
            {printed[s] && <span className="size-2 rounded-full bg-current" title="Có hình in" />}
          </button>
        ))}
      </div>
      {!garment.editLineItemId && (
        <ColorChoices
          colors={garment.config.colors}
          selected={garment.color}
          unavailable={(c) => (isColorAvailable(garment, c) ? null : `${c.name}: hết size ${garment.size}`)}
          onPick={setColor}
          className="flex-nowrap gap-0 border-l-[2.5px] border-ink px-4 max-lg:hidden"
        />
      )}
      <button
        type="button"
        aria-pressed={wholeShirt}
        aria-label="Xem cả áo"
        onClick={toggleWholeShirt}
        className="inked grid size-13 place-items-center bg-white aria-pressed:bg-ink aria-pressed:text-white lg:hidden"
      >
        <Shirt className="size-6" aria-hidden />
      </button>
    </div>
  )
}
