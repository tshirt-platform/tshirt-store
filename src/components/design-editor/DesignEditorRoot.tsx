"use client"

import { useEffect, useState } from "react"
import { isFlatPanel } from "@tshirt-platform/shared"
import PreviewScreen from "@/components/preview/PreviewScreen"
import { useDesignShortcuts } from "@/hooks/useDesignShortcuts"
import { useCanName } from "@/hooks/useNameList"
import { useRestoreDraft } from "@/hooks/useRestoreDraft"
import { useLoadSavedDesign } from "@/hooks/useLoadSavedDesign"
import { usePreview } from "@/hooks/usePreview"
import type { PictureOffer } from "@/lib/ai-pictures/offer"
import type { GarmentContext } from "@/lib/print/garment"
import { useNames } from "@/lib/names/names.store"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { useTemplates, type OfferedTemplates } from "@/lib/store/templates.store"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import DesignCanvas from "./DesignCanvas"
import Dock from "./Dock"
import { EditorErrorBoundary } from "./EditorErrorBoundary"
import EditorNote from "./EditorNote"
import EmptyHint from "./EmptyHint"
import MiniShirt from "./MiniShirt"
import { DraftCover, LineCover } from "./OpeningCover"
import PersonCheck from "./PersonCheck"
import SelectionPanel from "./SelectionPanel"
import SidePanel from "./SidePanel"
import ToolRail from "./ToolRail"
import TopBar from "./TopBar"

function Workbench({ garment, onPreview }: { garment: GarmentContext; onPreview: () => void }) {
  const { panel, closePanel } = useEditorUi()
  const selected = useDesignStore((s) => s.objects.find((o) => o.id === s.selectedId))
  const selectedId = selected?.id
  const canName = useCanName(garment)

  // On a phone the sheet at the bottom is either a panel or the controls, not both
  useEffect(() => {
    if (selectedId !== undefined && window.innerWidth < 1024) closePanel()
  }, [selectedId, closePanel])

  return (
    <>
      <DesignCanvas />
      <EmptyHint dark={garment.color.is_dark} flat={isFlatPanel(garment.shirtType)} />
      {garment.shirtType === "tshirt" && <MiniShirt garment={garment} />}
      <TopBar garment={garment} onPreview={onPreview} />
      <EditorNote garment={garment} />
      <PersonCheck />
      <ToolRail hidden={selected !== undefined} canRecolor={garment.editLineItemId === null} canName={canName} />
      <SidePanel garment={garment} />
      <Dock garment={garment} hidden={selected !== undefined || panel !== null} />
      {selected && <SelectionPanel key={selected.id} object={selected} />}
    </>
  )
}

type Props = { garment: GarmentContext; offered: OfferedTemplates; pictures: PictureOffer }

export default function DesignEditorRoot({ garment, offered, pictures }: Props) {
  const setGarment = useDesignStore((s) => s.setGarment)
  // The store's copy follows the colour and size chosen here; the prop is how it started
  const live = useDesignStore((s) => (s.garment?.productId === garment.productId && s.garment.editLineItemId === garment.editLineItemId ? s.garment : null))
  const { state: preview, open, close } = usePreview()
  const previewing = preview.phase !== "closed"
  const loading = preview.phase === "loading"
  const exporting = useDesignStore((s) => s.exporting)
  const { opening, failed } = useLoadSavedDesign(garment.editLineItemId)
  const draft = useRestoreDraft()
  const covered = opening || draft.phase !== "idle"
  useDesignShortcuts(!previewing && !exporting && !covered)

  useEffect(() => {
    useEditorUi.setState({ editor: { hidden: previewing, busy: loading, show: close } })
    return () => useEditorUi.setState({ editor: null })
  }, [previewing, loading, close])

  // Before the garment, whose arrival looks up the template of a link
  useEffect(() => useTemplates.setState(offered), [offered])
  useEffect(() => useAiPictures.setState({ offer: pictures }), [pictures])

  // Once: the page hands over the same garment anew when it is refreshed, and starting again would wipe the design.
  // Another product or cart line gets an editor of its own, see DesignEditorLoader
  const [start] = useState(garment)
  useEffect(() => {
    setGarment(start)
    if (new URL(window.location.href).searchParams.get("panel") === "names") useEditorUi.setState({ panel: "names" })
    return () => {
      useEditorUi.getState().closePanel()
      useNames.getState().close()
    }
  }, [start, setGarment])

  return (
    <EditorErrorBoundary>
      {previewing && live && (
        <div className="min-h-dvh lg:h-dvh">
          {preview.phase === "ready" ? (
            <PreviewScreen preview={preview.preview} garment={live} onBack={close} />
          ) : (
            <p role="status" className="grid h-dvh place-items-center bg-pink">
              <span className="display px-4 text-center text-5xl wrap-anywhere">{t("preview.opening")}</span>
            </p>
          )}
        </div>
      )}
      {/* Kept mounted while previewing, so the design is not lost */}
      <div
        // An edit made while the sides pass over the canvas would be lost
        inert={exporting || covered}
        className={cn(
          "relative h-dvh overflow-hidden bg-[radial-gradient(ellipse_60%_62%_at_50%_44%,#f1f5f3,var(--stage)_78%)] select-none",
          previewing && "hidden"
        )}
      >
        {live && <Workbench garment={live} onPreview={() => void open()} />}
      </div>
      {opening && <LineCover failed={failed} />}
      {!opening && draft.phase !== "idle" && <DraftCover phase={draft.phase} onSkip={draft.skip} onForget={draft.forget} />}
    </EditorErrorBoundary>
  )
}
