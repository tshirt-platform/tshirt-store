"use client"

import { useEffect } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Loader2, Redo2, Save, Undo2 } from "lucide-react"
import { useSaveDraft } from "@/hooks/useDesignDraft"
import type { GarmentContext } from "@/lib/print/garment"
import { useDesignStore } from "@/lib/store/design.store"

const ICON = "grid size-11 place-items-center transition-colors hover:bg-sun disabled:opacity-30 disabled:hover:bg-transparent"

interface Props {
  garment: GarmentContext
  onPreview: () => void
}

export default function TopBar({ garment, onPreview }: Props) {
  const { undo, redo, historyIndex } = useDesignStore()
  const steps = useDesignStore((s) => s.history.length)
  const exporting = useDesignStore((s) => s.exporting)
  const { saving, unsaved, save } = useSaveDraft()
  const home = garment.editLineItemId ? "/cart" : `/products/${garment.productId}`

  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])

  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-1 px-1 max-lg:border-b-[2.5px] max-lg:border-ink max-lg:bg-white lg:h-16 lg:px-3">
      <Link
        href={home}
        aria-label={garment.editLineItemId ? "Về giỏ hàng" : "Về trang sản phẩm"}
        className={ICON}
        onClick={(e) => {
          if (unsaved && !window.confirm("Thiết kế chưa lưu sẽ mất. Rời đi?")) e.preventDefault()
        }}
      >
        <ArrowLeft className="size-5" aria-hidden />
      </Link>
      <div className="min-w-0 leading-tight">
        <h1 className="truncate font-semibold max-lg:sr-only">{garment.productTitle ?? "Áo của bạn"}</h1>
        <p className="truncate text-sm font-semibold lg:text-[13px] lg:font-normal lg:text-ink-2">
          {garment.color.name}
          {garment.size && (
            <>
              , <span className="max-lg:sr-only">size </span>
              {garment.size}
            </>
          )}
        </p>
      </div>
      <div className="ml-auto flex">
        <button type="button" aria-label="Hoàn tác" title="Hoàn tác (Ctrl+Z)" disabled={historyIndex <= 0} onClick={() => void undo()} className={ICON}>
          <Undo2 className="size-5" aria-hidden />
        </button>
        <button type="button" aria-label="Làm lại" title="Làm lại (Ctrl+Shift+Z)" disabled={historyIndex >= steps - 1} onClick={() => void redo()} className={ICON}>
          <Redo2 className="size-5" aria-hidden />
        </button>
        <button type="button" aria-label="Lưu thiết kế" title="Lưu để sửa tiếp sau" disabled={saving || exporting} onClick={() => void save()} className={ICON}>
          {saving ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
        </button>
      </div>
      <button
        type="button"
        disabled={exporting}
        onClick={onPreview}
        className="ml-1 flex h-11 items-center gap-2 bg-ink pl-4 pr-3 font-semibold whitespace-nowrap text-white lg:shadow-[4px_4px_0_var(--pink)] transition-[translate,box-shadow] duration-100 active:translate-[2px] lg:active:shadow-[2px_2px_0_var(--pink)] max-lg:mr-1"
      >
        Xem áo <ArrowRight className="size-5" aria-hidden />
      </button>
    </header>
  )
}
