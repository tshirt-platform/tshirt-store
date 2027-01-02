"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, Download, ZoomIn, ZoomOut } from "lucide-react"
import { toast } from "sonner"
import { printableSides, type DesignSide } from "@tshirt-platform/shared"
import type { Preview } from "@/hooks/usePreview"
import { useSaveDesign } from "@/hooks/useSaveDesign"
import { finishedPicture } from "@/hooks/useServerPicture"
import { fieldsOf } from "@/lib/names/fields"
import { closestView, viewsFor, type PreviewView } from "@/lib/design/preview-views"
import { drawPhoto } from "@/lib/mockup/photo"
import type { GarmentContext } from "@/lib/print/garment"
import { capital, nounOf } from "@/lib/print/garment-words"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { BuyBar } from "./BuyBar"
import { useQuantityOffer } from "@/hooks/useQuantityOffer"
import { NamesOrder } from "@/components/names/NamesOrder"
import { OrderPanel } from "./OrderPanel"
import { PhotoStage } from "./PhotoStage"
import { ServerPicture } from "./ServerPicture"
import { TurnStage } from "./TurnStage"
import { ViewStrip } from "./ViewStrip"

const STAGE_BUTTON =
  "inked inline-flex h-12 items-center gap-2 bg-white px-3 font-semibold transition-colors hover:bg-sun aria-pressed:bg-sun lg:px-4"
const PICTURE_WIDTH = 1200

function download(blob: Blob): void {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = `${t("preview.fileName")}.jpg`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 2000)
}

interface Props {
  preview: Preview
  garment: GarmentContext
  onBack: () => void
}

/** The product as it will be worn or carried, and everything needed to order it */
export default function PreviewScreen({ preview, garment, onBack }: Props) {
  const editedSide = useDesignStore((s) => s.side)
  const printed = preview.sides.map((s) => s.side)
  const startSide: DesignSide = printed.includes(editedSide) ? editedSide : printed[0]
  const { color, shirtType, config } = garment
  const noun = capital(nounOf(shirtType))

  const views = useMemo(() => viewsFor(preview.mockups, color.hex, shirtType, printableSides(config)), [preview.mockups, color.hex, shirtType, config])
  const [picked, setPicked] = useState<PreviewView | null>(null)
  const [zoomed, setZoomed] = useState(false)
  const view = closestView(views, picked, startSide)
  const { save } = useSaveDesign()
  // Whoever does it, a list of names included: changes made now would not be in what is ordered
  const working = useEditorUi((s) => s.saving)
  const offer = useQuantityOffer(garment)
  const fields = useMemo(() => fieldsOf(preview.sides), [preview.sides])

  useEffect(() => {
    const offered = views.flatMap((v) => (v.kind === "photo" ? [v.mockup.id] : []))
    preview.renderer?.keep(offered)
  }, [views, preview.renderer])

  useEffect(() => {
    if (!zoomed) return
    const leave = (e: KeyboardEvent) => e.key === "Escape" && setZoomed(false)
    window.addEventListener("keydown", leave)
    return () => window.removeEventListener("keydown", leave)
  }, [zoomed])

  const picture = async (of: PreviewView, whole: boolean): Promise<Blob> =>
    (of.kind === "photo" && preview.renderer && (await drawPhoto(preview.renderer, of.mockup, of.side, color.hex, whole))) ||
    finishedPicture(preview, of, color, PICTURE_WIDTH)

  // The photo on screen stands for its side in the cart; the other side gets its first photo
  const pictureOf = (side: DesignSide) => {
    const onScreen = view.kind !== "turn" && view.side === side ? view : undefined
    const still = onScreen ?? views.find((v) => v.kind !== "turn" && v.side === side) ?? views[0]
    return picture(still, false)
  }

  const stage =
    view.kind === "turn" ? (
      <TurnStage artwork={preview.artwork} hex={color.hex} startSide={startSide} />
    ) : view.kind === "photo" && preview.renderer ? (
      <PhotoStage renderer={preview.renderer} view={view} colorName={color.name} hex={color.hex} zoomed={zoomed} middle={preview.artwork[view.side].middle} />
    ) : (
      <ServerPicture preview={preview} view={view} color={color} width={PICTURE_WIDTH} alt={t("preview.flat", { noun, color: color.name.toLowerCase() })} />
    )

  return (
    <div className="flex w-full flex-col bg-white lg:h-full lg:flex-row">
      <section aria-label={t("editor.title", { noun })} className="relative overflow-hidden bg-white max-lg:h-[calc(min(120vw,54svh)+7.75rem)] lg:flex-1">
        <div className="absolute inset-0 overflow-hidden bg-pink max-lg:bottom-31">{stage}</div>
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-between lg:inset-x-4 lg:top-4 [&>*]:pointer-events-auto">
          <button type="button" onClick={onBack} disabled={working} className={STAGE_BUTTON}>
            <ArrowLeft className="size-5" aria-hidden /> <span className="max-w-[40vw] truncate lg:max-w-xs">{t("preview.back")}</span>
          </button>
          <span className="flex gap-2">
            {view.kind === "photo" && preview.renderer && (
              <button type="button" aria-pressed={zoomed} aria-label={zoomed ? t("preview.zoomOut") : t("preview.zoomIn")} onClick={() => setZoomed(!zoomed)} className={STAGE_BUTTON}>
                {zoomed ? <ZoomOut className="size-5" aria-hidden /> : <ZoomIn className="size-5" aria-hidden />}
                <span className="max-lg:hidden">{zoomed ? t("preview.zoomOut") : t("preview.zoomIn")}</span>
              </button>
            )}
            {view.kind !== "turn" && (
              <button
                type="button"
                aria-label={t("preview.downloadThis")}
                onClick={() => picture(view, true).then(download, () => toast.error(t("preview.downloadFailed")))}
                className={STAGE_BUTTON}
              >
                <Download className="size-5" aria-hidden /> <span className="max-lg:hidden">{t("preview.download")}</span>
              </button>
            )}
          </span>
        </div>
        <ViewStrip
          preview={preview}
          views={views}
          current={view}
          color={color}
          hidden={zoomed}
          onPick={(v) => {
            setZoomed(false)
            setPicked(v)
          }}
        />
      </section>

      <div className={cn("flex flex-col border-ink max-lg:border-t-[2.5px] max-lg:pb-28 lg:w-[27.5rem] lg:border-l-[2.5px]", working && "pointer-events-none")}>
        {fields.length > 0 ? (
          <NamesOrder garment={garment} sides={preview.sides} fields={fields} pictureOf={pictureOf} onEdit={onBack} />
        ) : (
          <>
            <div inert={working} className="flex-1 lg:overflow-y-auto">
              <OrderPanel garment={garment} sides={preview.sides} offer={offer} onEdit={onBack} />
            </div>
            <BuyBar garment={garment} sides={preview.sides.length} tier={offer.tier} working={working} onAdd={() => void save(pictureOf)} />
          </>
        )}
      </div>
    </div>
  )
}
