"use client"

import { useEffect } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Loader2, Redo2, Save, Undo2 } from "lucide-react"
import { useSaveDraft } from "@/hooks/useDesignDraft"
import { isSmallFrame } from "@/lib/canvas/camera"
import type { GarmentContext } from "@/lib/print/garment"
import { capital, nounOf, sizeText } from "@/lib/print/garment-words"
import { productHref } from "@/lib/product/hrefs"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { ReplaceDialog } from "./ReplaceDialog"

const ICON = "grid size-11 place-items-center transition-colors hover:bg-sun disabled:opacity-30 disabled:hover:bg-transparent"

interface Props {
  garment: GarmentContext
  onPreview: () => void
}

export default function TopBar({ garment, onPreview }: Props) {
  const { undo, redo, historyIndex } = useDesignStore()
  const steps = useDesignStore((s) => s.history.length)
  const exporting = useDesignStore((s) => s.exporting)
  const { wholeShirt } = useEditorUi()
  const { saving, unsaved, save, asking, answer } = useSaveDraft()
  const closeUp = useDesignStore((s) => s.layout !== null && isSmallFrame(s.layout)) && !wholeShirt
  const noun = nounOf(garment.shirtType)
  const home = garment.editLineItemId ? "/cart" : productHref(garment)

  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])

  return (
    <header className={cn(
        "absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-1 border-ink px-1 max-lg:border-b-[2.5px] max-lg:bg-white lg:h-16 lg:px-3",
        // Close to a small frame there is cloth behind the bar, in any colour
        closeUp && "lg:border-b-[2.5px] lg:bg-white"
      )}>
      <Link
        href={home}
        aria-label={garment.editLineItemId ? t("editor.toCart") : t("editor.toProduct")}
        className={ICON}
        onClick={(e) => {
          if (unsaved && !window.confirm(t("editor.leave"))) e.preventDefault()
        }}
      >
        <ArrowLeft className="size-5" aria-hidden />
      </Link>
      <div className="min-w-0 leading-tight">
        <h1 className="truncate font-semibold max-lg:sr-only">{garment.productTitle ?? t("editor.title", { noun: capital(noun) })}</h1>
        <p className="truncate text-sm font-semibold lg:text-[13px] lg:font-normal lg:text-ink-2">
          {garment.color.name}
          {garment.size && (
            <>
              , <span className="lg:hidden">{garment.size}</span>
              <span className="max-lg:hidden">{sizeText(garment.size)}</span>
            </>
          )}
        </p>
      </div>
      <div className="ml-auto flex shrink-0">
        <button type="button" aria-label={t("editor.undo")} title={`${t("editor.undo")} (Ctrl+Z)`} disabled={historyIndex <= 0} onClick={() => void undo()} className={ICON}>
          <Undo2 className="size-5" aria-hidden />
        </button>
        <button type="button" aria-label={t("editor.redo")} title={`${t("editor.redo")} (Ctrl+Shift+Z)`} disabled={historyIndex >= steps - 1} onClick={() => void redo()} className={ICON}>
          <Redo2 className="size-5" aria-hidden />
        </button>
        <button type="button" aria-label={t("editor.save")} title={t("editor.saveTip")} disabled={saving || exporting} onClick={() => void save()} className={ICON}>
          {saving ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
        </button>
      </div>
      <button
        type="button"
        disabled={exporting}
        onClick={onPreview}
        className="ml-1 flex h-11 items-center gap-2 bg-ink pl-4 pr-3 font-semibold whitespace-nowrap text-white lg:shadow-[4px_4px_0_var(--pink)] transition-[translate,box-shadow] duration-100 active:translate-[2px] lg:active:shadow-[2px_2px_0_var(--pink)] max-lg:mr-1"
      >
        <span className="max-w-[34vw] truncate lg:max-w-xs">{t("editor.preview", { noun })}</span> <ArrowRight className="size-5 shrink-0" aria-hidden />
      </button>
      <ReplaceDialog savedAt={asking} noun={noun} onAnswer={answer} />
    </header>
  )
}
