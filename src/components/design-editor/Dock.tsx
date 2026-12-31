"use client"

import { Maximize, Shirt } from "lucide-react"
import { ColorChoices } from "@/components/preview/ColorChoices"
import { SIDE_LABEL } from "@/lib/design/preview-views"
import { sideHasContent } from "@/lib/design/save"
import { isSmallFrame } from "@/lib/canvas/camera"
import { nounOf } from "@/lib/print/garment-words"
import { colorProblem, sidesOf, type GarmentContext } from "@/lib/print/garment"
import { designColors } from "@/lib/product/choice"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { cn } from "@/lib/utils"

/** Which side is in view, and the fabric */
export default function Dock({ garment, hidden }: { garment: GarmentContext; hidden: boolean }) {
  const { side, setSide, setColor, objects, frontJson, backJson } = useDesignStore()
  const layout = useDesignStore((s) => s.layout)
  const sides = sidesOf(garment)
  const noun = nounOf(garment.shirtType)
  const { wholeShirt, toggleWholeShirt } = useEditorUi()
  const printed = {
    front: side === "front" ? objects.length > 0 : sideHasContent(frontJson),
    back: side === "back" ? objects.length > 0 : sideHasContent(backJson),
  }
  const small = layout !== null && isSmallFrame(layout)
  const anything = sides.length > 1 || !garment.editLineItemId || small
  const Whole = noun === "áo" ? Shirt : Maximize
  return (
    <div
      className={cn(
        "absolute z-10 flex items-center justify-between max-lg:inset-x-3 max-lg:bottom-[calc(4.6rem+env(safe-area-inset-bottom))] lg:bottom-5 lg:left-1/2 lg:-translate-x-1/2 lg:bg-white lg:inked",
        hidden && "max-lg:hidden",
        !anything && "lg:hidden"
      )}
    >
      {sides.length > 1 && <div role="group" aria-label={`Mặt ${noun}`} className="flex bg-white max-lg:inked">
        {sides.map((s) => (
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
      </div>}
      {!garment.editLineItemId && (
        <ColorChoices
          noun={noun}
          colors={designColors(garment)}
          selected={garment.color}
          unavailable={(c) => colorProblem(garment, c)}
          onPick={setColor}
          className={cn("flex-nowrap gap-0 border-ink px-4 max-lg:hidden", sides.length > 1 && "border-l-[2.5px]")}
        />
      )}
      <button
        type="button"
        aria-pressed={wholeShirt}
        aria-label={`Xem cả ${noun}`}
        onClick={toggleWholeShirt}
        className={cn(
          "ml-auto grid size-13 place-items-center bg-white aria-pressed:bg-ink aria-pressed:text-white max-lg:inked lg:size-12 lg:border-l-[2.5px] lg:border-ink",
          // A desktop has room for all of it, unless the frame is too small to work on from there
          !small && "lg:hidden"
        )}
      >
        <Whole className="size-6" aria-hidden />
      </button>
    </div>
  )
}
