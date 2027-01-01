"use client"

import { useCallback, useState } from "react"
import { toGarmentMeasurements, type DesignSide } from "@tshirt-platform/shared"
import { SIDE_LABEL } from "@/lib/design/preview-views"
import { sidesOf, type GarmentContext } from "@/lib/print/garment"
import { madeColors } from "@/lib/product/choice"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { GarmentPicture } from "./GarmentPicture"
import { PrintFrame } from "./PrintFrame"
import { ShopPhoto } from "./ShopPhoto"

export type StageView = DesignSide | { photo: string }

interface Props {
  garment: GarmentContext
  title: string
  photos: string[]
  view: StageView
  onView: (view: StageView) => void
  onBroken: (photo: string) => void
}

const SIDES: DesignSide[] = ["front", "back"]

function Thumb({ label, active, onClick, children }: { label: string; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} onClick={onClick} className="inked size-18 shrink-0 overflow-clip bg-white p-1 aria-pressed:bg-sun aria-pressed:shadow-[0_5px_0_var(--ink)] lg:size-20">
      {children}
    </button>
  )
}

function describe(garment: GarmentContext, product: string, shown: DesignSide | null): string {
  if (!shown) return t("buy.view.photoOf", { product })
  const side = SIDE_LABEL[shown].toLowerCase()
  return madeColors(garment).length > 0 ? t("buy.view.drawingColor", { product, side, color: garment.color.name }) : t("buy.view.drawing", { product, side })
}

/** The product from the front and the back in the colour being chosen, and the shop's photos */
export function ProductStage({ garment, title, photos, view, onView, onBroken }: Props) {
  const measurements = toGarmentMeasurements(garment.config)
  const printed = garment.usesDefaultConfig ? [] : sidesOf(garment)
  const side = typeof view === "string" ? view : null
  const photo = typeof view === "string" ? null : view.photo
  // The photographed T-shirt has less room around it than a drawing
  const roomy = side && garment.shirtType === "tshirt" && "p-[3%]"

  return (
    <div className="border-ink bg-stage max-lg:border-b-[2.5px] lg:border-r-[2.5px]">
      <div className="flex flex-col lg:sticky lg:top-16 lg:h-[calc(100svh-7rem)]">
        <div
          role="img"
          aria-label={describe(garment, title, side)}
          className={cn("relative min-h-0 overflow-clip max-lg:aspect-square lg:flex-1", roomy)}
        >
          {side ? (
            <GarmentPicture garment={measurements} hex={garment.color.hex} side={side}>
              {printed.includes(side) && <PrintFrame garment={garment} side={side} />}
            </GarmentPicture>
          ) : (
            photo && <Photo key={photo} src={photo} alt="" onBroken={onBroken} className="size-full object-contain" />
          )}
          {side && !garment.usesDefaultConfig && !printed.includes(side) && (
            <p className="absolute top-4 left-4 bg-ink px-3 py-1.5 text-[15px] font-semibold text-white lg:left-8">{t("buy.view.notPrinted", { side: SIDE_LABEL[side] })}</p>
          )}
        </div>
        <div role="group" aria-label={t("buy.views")} className="flex shrink-0 gap-3 overflow-x-auto px-4 pt-1 pb-4 lg:px-8 lg:pb-6">
          {SIDES.map((s) => (
            <Thumb key={s} label={SIDE_LABEL[s]} active={side === s} onClick={() => onView(s)}>
              <GarmentPicture garment={measurements} hex={garment.color.hex} side={s} />
            </Thumb>
          ))}
          {photos.map((url, i) => (
            <Thumb key={url} label={t("buy.view.photo", { number: i + 1 })} active={photo === url} onClick={() => onView({ photo: url })}>
              <Photo src={url} alt="" onBroken={onBroken} className="size-full object-cover" />
            </Thumb>
          ))}
        </div>
      </div>
    </div>
  )
}

function Photo({ src, onBroken, ...rest }: { src: string; alt: string; className: string; onBroken: (photo: string) => void }) {
  return <ShopPhoto src={src} onBroken={useCallback(() => onBroken(src), [onBroken, src])} {...rest} />
}

/** Which picture is on show, and which photos turned out to be gone */
export function useStage(photos: string[], drawnFirst: boolean) {
  const [gone, setGone] = useState<string[]>([])
  const [picked, setPicked] = useState<StageView | null>(null)
  const shown = photos.filter((p) => !gone.includes(p))
  const first: StageView = shown.length > 0 && !drawnFirst ? { photo: shown[0] } : "front"
  const lost = picked !== null && typeof picked !== "string" && gone.includes(picked.photo)
  return {
    photos: shown,
    view: picked === null || lost ? first : picked,
    setView: setPicked,
    onBroken: useCallback((photo: string) => setGone((list) => (list.includes(photo) ? list : [...list, photo])), []),
    /** A photo shows one colour only; the drawing follows the one being chosen */
    showColor: () => setPicked((v) => (typeof v === "string" ? v : "front")),
  }
}
