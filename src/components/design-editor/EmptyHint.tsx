"use client"

import { useAddToDesign } from "@/hooks/useAddToDesign"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { cn } from "@/lib/utils"

/** What to do first, on the shirt itself. Lets go of the space as soon as something is added */
export default function EmptyHint({ dark, noun }: { dark: boolean; noun: string }) {
  const empty = useDesignStore((s) => s.canvas !== null && s.objects.length === 0)
  const side = useDesignStore((s) => s.side)
  const { panel, togglePanel } = useEditorUi()
  const { addWords } = useAddToDesign()
  if (!empty || panel) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[30%] z-[5] flex flex-col items-center gap-3 lg:top-[34%]">
      <p className={cn("display text-3xl lg:text-4xl", dark ? "text-white" : "text-ink")}>
        {side === "front" ? "Bắt đầu từ đâu?" : noun === "áo" ? "Lưng áo còn trống" : "Mặt sau còn trống"}
      </p>
      <div className="flex gap-2 *:pointer-events-auto">
        <button type="button" onClick={() => void addWords()} className="inked h-12 bg-ink px-5 font-semibold text-white">
          Thêm chữ
        </button>
        <button type="button" onClick={() => togglePanel("templates")} className="inked h-12 bg-white px-5 font-semibold hover:bg-sun">
          Chọn mẫu
        </button>
      </div>
    </div>
  )
}
