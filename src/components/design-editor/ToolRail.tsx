"use client"

import { useRef } from "react"
import { ImagePlus, Layers, Sparkles, Type, WandSparkles } from "lucide-react"
import { useAddToDesign } from "@/hooks/useAddToDesign"
import { selectObject } from "@/hooks/useSelection"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi, type EditorPanel } from "@/lib/store/editor-ui.store"
import { useTemplates } from "@/lib/store/templates.store"
import { cn } from "@/lib/utils"

const TOOL =
  "flex h-[3.75rem] flex-1 flex-col items-center justify-center gap-1 text-[13px] font-semibold transition-colors hover:bg-sun aria-expanded:bg-ink aria-expanded:text-white lg:h-16 lg:w-[4.5rem] lg:flex-none"

/** What can be put on the shirt. A bar at the bottom of a phone, a rail on the left of a desktop */
export default function ToolRail({ hidden, canRecolor }: { hidden: boolean; canRecolor: boolean }) {
  const file = useRef<HTMLInputElement>(null)
  const { addPicture, addWords } = useAddToDesign()
  const { panel, togglePanel } = useEditorUi()
  const hasTemplates = useTemplates((s) => s.templates.length > 0)
  const canDraw = useAiPictures((s) => s.offer !== null)
  const fabric = useDesignStore((s) => s.garment?.color.hex)

  const opener = (name: EditorPanel) => ({
    type: "button" as const,
    "aria-expanded": panel === name,
    onClick: () => {
      if (window.innerWidth < 1024) selectObject(null)
      togglePanel(name)
    },
  })

  return (
    <nav
      aria-label="Công cụ"
      className={cn(
        "absolute z-10 flex bg-white max-lg:inset-x-0 max-lg:bottom-0 max-lg:border-t-[2.5px] max-lg:border-ink max-lg:pb-[env(safe-area-inset-bottom)] lg:left-4 lg:top-20 lg:flex-col lg:inked",
        hidden && "max-lg:hidden"
      )}
    >
      <button type="button" className={TOOL} onClick={() => void addWords()}>
        <Type className="size-6" aria-hidden /> Chữ
      </button>
      <button type="button" className={TOOL} onClick={() => file.current?.click()}>
        <ImagePlus className="size-6" aria-hidden /> Ảnh
      </button>
      {hasTemplates && (
        <button {...opener("templates")} className={TOOL}>
          <Sparkles className="size-6" aria-hidden /> Mẫu
        </button>
      )}
      {canDraw && (
        <button {...opener("ai")} className={TOOL}>
          <WandSparkles className="size-6" aria-hidden /> Vẽ AI
        </button>
      )}
      {canRecolor && (
        <button {...opener("colors")} className={cn(TOOL, "lg:hidden")}>
          <span className="inked size-6 rounded-full" style={{ backgroundColor: fabric }} aria-hidden /> Màu vải
        </button>
      )}
      <button {...opener("layers")} className={TOOL}>
        <Layers className="size-6" aria-hidden /> Lớp
      </button>
      <input
        ref={file}
        type="file"
        aria-label="Chọn ảnh"
        accept=".jpg,.jpeg,.png,.svg"
        className="hidden"
        onChange={(e) => {
          const chosen = e.target.files?.[0]
          e.target.value = "" // so the same file can be chosen again
          if (chosen) void addPicture(chosen)
        }}
      />
    </nav>
  )
}
