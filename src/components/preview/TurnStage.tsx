"use client"

import { useEffect, useRef, useState } from "react"
import type { DesignSide } from "@tshirt-platform/shared"
import type { PlacedArtwork } from "@/lib/mockup/artwork"
import { mountShirt3D, type Shirt3D } from "@/lib/shirt3d/shirt"

interface Props {
  artwork: Record<DesignSide, PlacedArtwork>
  hex: string
  startSide: DesignSide
}

const STEP = Math.PI / 6

/** The shirt on its own: drag it, or use the arrow keys, to see both sides */
export function TurnStage({ artwork, hex, startSide }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const shirt = useRef<Shirt3D | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading")
  const latest = useRef(hex)

  useEffect(() => {
    latest.current = hex
    shirt.current?.setColor(hex)
  }, [hex])

  useEffect(() => {
    if (!holder.current) return
    let live = true
    // A canvas keeps its WebGL context for life, so every mount brings its own
    const el = document.createElement("canvas")
    el.className = "size-full"
    holder.current.append(el)
    mountShirt3D(el, { hex: latest.current, yaw: startSide === "back" ? Math.PI - 0.3 : -0.3, fit: 0.86 })
      .then((made) => {
        if (!live) return made?.destroy()
        made?.setArtwork("front", artwork.front.canvas)
        made?.setArtwork("back", artwork.back.canvas)
        made?.setColor(latest.current)
        shirt.current = made
        setState(made ? "ready" : "failed")
      })
      .catch(() => live && setState("failed"))
    return () => {
      live = false
      shirt.current?.destroy()
      shirt.current = null
      el.remove()
    }
  }, [artwork, startSide])

  return (
    <div className="absolute inset-0 bg-pink">
      <div
        ref={holder}
        tabIndex={0}
        role="img"
        aria-label="Áo 3D mang thiết kế của bạn. Kéo hoặc dùng phím mũi tên để xoay"
        className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing lg:left-28"
        onKeyDown={(e) => {
          const turn = { ArrowLeft: -STEP, ArrowRight: STEP }[e.key]
          if (!turn) return
          e.preventDefault()
          shirt.current?.turnBy(turn)
        }}
      />
      {state !== "ready" && (
        <p role="status" className="inked absolute left-1/2 top-1/2 -translate-1/2 bg-white px-4 py-2 font-semibold">
          {state === "loading" ? "Đang dựng áo…" : "Trình duyệt này không xoay được áo 3D"}
        </p>
      )}
    </div>
  )
}
