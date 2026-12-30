"use client"

import { useEffect } from "react"
import { useDesignStore } from "@/lib/store/design.store"
import { useDesignShortcuts } from "@/hooks/useDesignShortcuts"
import { useLoadSavedDesign } from "@/hooks/useLoadSavedDesign"
import { useRestoreDraft } from "@/hooks/useDesignDraft"
import { usePreview } from "@/hooks/usePreview"
import { cn } from "@/lib/utils"
import type { GarmentContext } from "@/lib/print/garment"
import { EditorErrorBoundary } from "./EditorErrorBoundary"
import DesignCanvas from "./DesignCanvas"
import ToolBar from "./ToolBar"
import TextEditor from "./TextEditor"
import TextContextPanel from "./TextContextPanel"
import ImageUploader from "./ImageUploader"
import LayerPanel from "./LayerPanel"
import EditorActions from "./EditorActions"
import PreviewScreen from "@/components/preview/PreviewScreen"
import SideToggle from "./SideToggle"
import ColorPicker from "./ColorPicker"
import ContrastWarning from "./ContrastWarning"

import DpiIndicator from "./DpiIndicator"

interface DesignEditorRootProps {
  garment: GarmentContext
}

export default function DesignEditorRoot({ garment }: DesignEditorRootProps) {
  const setGarment = useDesignStore((s) => s.setGarment)
  const ready = useDesignStore((s) => s.garment?.productId === garment.productId)
  useDesignShortcuts()
  useLoadSavedDesign()
  useRestoreDraft()
  const { state: preview, open, close } = usePreview()
  const live = useDesignStore((s) => s.garment)
  const previewing = preview.phase !== "closed"

  useEffect(() => {
    setGarment(garment)
  }, [garment, setGarment])

  return (
    <EditorErrorBoundary>
      {previewing && live && (
        <div className="min-h-[calc(100dvh-64px)] lg:h-[calc(100dvh-64px)]">
          {preview.phase === "ready" ? (
            <PreviewScreen preview={preview.preview} garment={live} onBack={close} />
          ) : (
            <p role="status" className="grid h-[calc(100dvh-64px)] place-items-center bg-pink">
              <span className="display text-5xl">Đang lên áo…</span>
            </p>
          )}
        </div>
      )}
      {/* Kept mounted while previewing, so the design is not lost */}
      <div className={cn("flex h-[calc(100vh-64px)] flex-col md:flex-row", previewing && "hidden")}>
        {/* Toolbar */}
        <ToolBar />

        {/* Canvas area */}
        <div className="relative flex flex-1 flex-col overflow-hidden">
          {/* Top bar: side toggle + colour + DPI indicator */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 bg-white px-4 py-2">
            <div className="flex flex-wrap items-center gap-3">
              <SideToggle />
              {!garment.editLineItemId && <ColorPicker />}
              <DpiIndicator />
            </div>
            <EditorActions onContinue={open} />
          </div>

          {garment.configError && (
            <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-800">
              Cấu hình in của sản phẩm không hợp lệ ({garment.configError}) —
              đang dùng số đo mặc định.
            </div>
          )}

          <ContrastWarning />

          <div className="relative flex-1 overflow-hidden bg-stage">
            <TextContextPanel />
            {ready && <DesignCanvas />}
          </div>
        </div>

        {/* Right panel: layers */}
        <div className="hidden w-64 border-l border-black/5 bg-white md:block">
          <LayerPanel />
        </div>

        {/* Invisible components */}
        <TextEditor />
        <ImageUploader />
      </div>
    </EditorErrorBoundary>
  )
}
