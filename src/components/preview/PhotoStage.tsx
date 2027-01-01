"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { PreviewView } from "@/lib/design/preview-views"
import { prefersStillness, tween } from "@/lib/animate"
import { mixHex } from "@/lib/mockup/color"
import type { MockupRenderer } from "@/lib/mockup/renderer"
import { closeUp, cropTo, holdInside, restingCamera, type Camera } from "@/lib/mockup/view"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

type PhotoView = Extract<PreviewView, { kind: "photo" }>

interface Props {
  renderer: MockupRenderer
  view: PhotoView
  colorName: string
  hex: string
  zoomed: boolean
  /** Vertical middle of the design on this side, for the close-up */
  middle: number
}

const COLOR_MS = 320
const ZOOM_MS = 420
const WIPE: KeyframeAnimationOptions = { duration: 460, easing: "cubic-bezier(.65,0,.35,1)" }

/** The design on a photo of a person, filling the frame. Colours blend, photos wipe over each other */
export function PhotoStage({ renderer, view, colorName, hex, zoomed, middle }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLCanvasElement>(null)
  const under = useRef<HTMLCanvasElement>(null)
  // What is on screen now; animations write to it many times a second, so it is not React state
  const shown = useRef<{ view: PhotoView; hex: string; camera: Camera } | null>(null)
  const stop = useRef(() => {})
  const grip = useRef<{ x: number; y: number; camera: Camera } | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  const frame = () => {
    const el = box.current
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    return {
      width: Math.max(1, Math.round((el?.clientWidth ?? 1) * ratio)),
      height: Math.max(1, Math.round((el?.clientHeight ?? 1) * ratio)),
    }
  }

  const paint = useCallback(() => {
    const now = shown.current
    if (!now || !top.current) return
    const { width, height } = frame()
    const { mockup, side } = now.view
    const crop = cropTo(mockup, width, height, now.camera)
    renderer.draw(top.current, { mockup, side, hex: now.hex, view: crop, width, height })
  }, [renderer])

  useEffect(() => {
    let live = true
    const before = shown.current
    if (before?.view.key === view.key) return
    setLoading(true)
    setFailed(false)
    renderer
      .load(view.mockup)
      .then(() => {
        if (!live) return
        stop.current()
        const old = shown.current
        if (old && top.current && under.current) {
          under.current.width = top.current.width
          under.current.height = top.current.height
          under.current.getContext("2d")?.drawImage(top.current, 0, 0)
        }
        shown.current = { view, hex, camera: restingCamera(view.mockup) }
        paint()
        if (old && !prefersStillness()) {
          top.current?.animate([{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0)" }], WIPE)
        }
        setLoading(false)
      })
      .catch(() => {
        if (!live) return
        setLoading(false)
        setFailed(true)
      })
    return () => {
      live = false
    }
    // The colour has its own effect below; a new photo simply starts in the colour of the moment
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderer, view, paint])

  useEffect(() => {
    const now = shown.current
    if (!now || now.hex === hex || now.view.key !== view.key) return
    const from = now.hex
    stop.current()
    stop.current = tween(COLOR_MS, (share) => {
      if (shown.current) shown.current.hex = share === 1 ? hex : mixHex(from, hex, share)
      paint()
    })
  }, [hex, view, paint])

  useEffect(() => {
    const now = shown.current
    if (!now || now.view.key !== view.key) return
    const { width, height } = frame()
    const from = { ...now.camera }
    const to = zoomed ? closeUp(view.mockup, width, height, middle) : restingCamera(view.mockup)
    if (from.zoom === to.zoom) return
    stop.current()
    now.hex = hex
    stop.current = tween(ZOOM_MS, (share) => {
      const blend = (a: number, b: number) => a + (b - a) * share
      if (shown.current) {
        shown.current.camera = { zoom: blend(from.zoom, to.zoom), x: blend(from.x, to.x), y: blend(from.y, to.y) }
      }
      paint()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomed, view, middle, paint])

  useEffect(() => {
    if (!box.current) return
    const resized = new ResizeObserver(paint)
    resized.observe(box.current)
    return () => {
      resized.disconnect()
      stop.current()
    }
  }, [paint])

  function drag(e: React.PointerEvent<HTMLDivElement>) {
    const now = shown.current
    if (!grip.current || !now) return
    const { width, height } = frame()
    const crop = cropTo(now.view.mockup, width, height, grip.current.camera)
    const el = e.currentTarget
    const x = grip.current.camera.x - ((e.clientX - grip.current.x) / el.clientWidth) * crop.w
    const y = grip.current.camera.y - ((e.clientY - grip.current.y) / el.clientHeight) * crop.h
    now.camera = holdInside({ ...grip.current.camera, x, y }, crop)
    paint()
  }

  return (
    <div
      ref={box}
      role="img"
      aria-label={t("preview.onPerson", { color: colorName.toLowerCase(), view: view.label })}
      className={cn("absolute inset-0", zoomed && "cursor-grab touch-none active:cursor-grabbing")}
      onPointerDown={(e) => {
        if (!zoomed || !shown.current) return
        stop.current()
        grip.current = { x: e.clientX, y: e.clientY, camera: { ...shown.current.camera } }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={drag}
      onPointerUp={() => (grip.current = null)}
      onPointerCancel={() => (grip.current = null)}
    >
      <canvas ref={under} className="absolute inset-0 size-full" />
      <canvas ref={top} className="absolute inset-0 size-full" />
      {(loading || failed) && (
        <p role="status" className="inked absolute left-1/2 top-1/2 -translate-1/2 bg-white px-4 py-2 font-semibold">
          {failed ? t("preview.photoFailed") : t("preview.photoLoading")}
        </p>
      )}
    </div>
  )
}
