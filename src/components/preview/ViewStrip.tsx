"use client"

import { useEffect, useRef, useState } from "react"
import type { GarmentColor } from "@tshirt-platform/shared"
import type { Preview } from "@/hooks/usePreview"
import { SIDE_LABEL, type PreviewView } from "@/lib/design/preview-views"
import { cropTo, restingCamera } from "@/lib/mockup/view"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { ServerPicture } from "./ServerPicture"

const [THUMB_WIDTH, THUMB_HEIGHT] = [208, 236]
const THUMB_ZOOM = 1.25

function PhotoThumb({ preview, view, hex }: { preview: Preview; view: Extract<PreviewView, { kind: "photo" }>; hex: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const { renderer } = preview
  useEffect(() => {
    let live = true
    renderer
      ?.load(view.mockup)
      .then(() => {
        if (!live || !canvas.current) return
        const { mockup, side } = view
        const crop = cropTo(mockup, THUMB_WIDTH, THUMB_HEIGHT, { ...restingCamera(mockup), zoom: THUMB_ZOOM })
        renderer.draw(canvas.current, { mockup, side, hex, view: crop, width: THUMB_WIDTH, height: THUMB_HEIGHT })
        setReady(true)
      })
      .catch(() => {}) // the stage says so when this photo is picked
    return () => {
      live = false
    }
  }, [renderer, view, hex])
  return <canvas ref={canvas} className={cn("size-full object-cover transition-opacity", !ready && "opacity-0")} />
}

interface Props {
  preview: Preview
  views: PreviewView[]
  current: PreviewView
  color: GarmentColor
  hidden: boolean
  onPick: (view: PreviewView) => void
}

/** The other ways to look at the shirt. Beside the print on wide screens, below it on phones: never on it */
export function ViewStrip({ preview, views, current, color, hidden, onPick }: Props) {
  return (
    <div
      role="group"
      aria-label={t("preview.views")}
      className={cn(
        "absolute z-10 flex gap-2 transition-[opacity,visibility] duration-200 max-lg:inset-x-0 max-lg:bottom-0 max-lg:overflow-x-auto max-lg:px-3 max-lg:pb-3 max-lg:pt-2 max-lg:[scrollbar-width:none] lg:left-4 lg:top-20 lg:max-h-[calc(100%-6rem)] lg:flex-col lg:overflow-y-auto lg:pr-3 lg:[scrollbar-width:none]",
        hidden && "invisible opacity-0"
      )}
    >
      {views.map((view) => {
        const active = view.key === current.key
        return (
          <button
            key={view.key}
            type="button"
            aria-pressed={active}
            title={view.label}
            onClick={() => onPick(view)}
            className={cn(
              "inked shrink-0 bg-white text-center text-[13px] font-semibold leading-7 transition-transform duration-200 ease-out max-lg:w-[4.6rem] lg:w-24",
              active && "bg-sun shadow-[0_6px_0_var(--ink)] max-lg:-translate-y-1.5 lg:translate-x-1.5 lg:shadow-[-6px_0_0_var(--ink)]"
            )}
          >
            <span className="block h-[4.75rem] overflow-hidden bg-pink lg:h-[clamp(3.25rem,10vh,5.75rem)]">
              {view.kind === "turn" ? (
                <svg viewBox="0 0 48 48" aria-hidden className="mx-auto h-full w-12 fill-none stroke-ink stroke-[2.5]">
                  <path d="M17 13 9 18l4 7 4-2v13h14V23l4 2 4-7-8-5c-2 4-12 4-14 0Z" strokeLinejoin="round" />
                  <path d="M8 38c8 6 24 6 32 0m0 0-1 5m1-5-5-1" strokeLinecap="round" />
                </svg>
              ) : view.kind === "photo" && preview.renderer ? (
                <PhotoThumb preview={preview} view={view} hex={color.hex} />
              ) : (
                <ServerPicture preview={preview} view={view} color={color} width={240} alt="" />
              )}
            </span>
            <span className="line-clamp-2 px-0.5 wrap-anywhere">{view.kind !== "photo" ? view.label : view.side === "back" ? SIDE_LABEL.back : view.label.split(",")[0]}</span>
          </button>
        )
      })}
    </div>
  )
}
