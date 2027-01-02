"use client"

import { useRef } from "react"
import { ImagePlus, Layers, ListOrdered, Sparkles, Type, WandSparkles } from "lucide-react"
import { useAddToDesign } from "@/hooks/useAddToDesign"
import { selectObject } from "@/hooks/useSelection"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi, type EditorPanel } from "@/lib/store/editor-ui.store"
import { useTemplates } from "@/lib/store/templates.store"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

const TOOL =
  "flex h-[3.75rem] min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[13px] font-semibold transition-colors hover:bg-sun aria-expanded:bg-ink aria-expanded:text-white lg:h-16 lg:w-[4.5rem] lg:flex-none"

/** One line, cut off where a shop chose a longer word than there is room for */
const Name = ({ children }: { children: string }) => <span className="max-w-full truncate px-0.5">{children}</span>

/** What can be put on the shirt. A bar at the bottom of a phone, a rail on the left of a desktop */
export default function ToolRail({ hidden, canRecolor, canName }: { hidden: boolean; canRecolor: boolean; canName: boolean }) {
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
      aria-label={t("tool.nav")}
      className={cn(
        "absolute z-10 flex bg-white max-lg:inset-x-0 max-lg:bottom-0 max-lg:border-t-[2.5px] max-lg:border-ink max-lg:pb-[env(safe-area-inset-bottom)] lg:left-4 lg:top-20 lg:flex-col lg:inked",
        hidden && "max-lg:hidden"
      )}
    >
      <button type="button" className={TOOL} onClick={() => void addWords()}>
        <Type className="size-6" aria-hidden /> <Name>{t("tool.text")}</Name>
      </button>
      <button type="button" className={TOOL} onClick={() => file.current?.click()}>
        <ImagePlus className="size-6" aria-hidden /> <Name>{t("tool.image")}</Name>
      </button>
      {hasTemplates && (
        <button {...opener("templates")} className={TOOL}>
          <Sparkles className="size-6" aria-hidden /> <Name>{t("tool.templates")}</Name>
        </button>
      )}
      {canDraw && (
        <button {...opener("ai")} className={TOOL}>
          <WandSparkles className="size-6" aria-hidden /> <Name>{t("tool.ai")}</Name>
        </button>
      )}
      {canName && (
        <button {...opener("names")} className={TOOL}>
          <ListOrdered className="size-6" aria-hidden /> <Name>{t("tool.names")}</Name>
        </button>
      )}
      {canRecolor && (
        <button {...opener("colors")} className={cn(TOOL, "lg:hidden")}>
          <span className="inked size-6 rounded-full" style={{ backgroundColor: fabric }} aria-hidden /> <Name>{t("tool.cloth")}</Name>
        </button>
      )}
      <button {...opener("layers")} className={TOOL}>
        <Layers className="size-6" aria-hidden /> <Name>{t("tool.layers")}</Name>
      </button>
      <input
        ref={file}
        type="file"
        aria-label={t("tool.chooseFile")}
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
