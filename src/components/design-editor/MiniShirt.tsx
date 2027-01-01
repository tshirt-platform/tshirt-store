"use client"

import { useEffect, useRef, useState } from "react"
import type { DesignSide } from "@tshirt-platform/shared"
import { tween } from "@/lib/animate"
import { renderSideOffscreen } from "@/lib/canvas/offscreen"
import { placeArtwork } from "@/lib/mockup/artwork"
import { layoutForGarment, sidesOf, type GarmentContext } from "@/lib/print/garment"
import { mountShirt3D, type Shirt3D } from "@/lib/shirt3d/shirt"
import { useDesignStore } from "@/lib/store/design.store"
import { t } from "@/lib/texts"

const SETTLE_MS = 250

/** A small shirt that turns and wears the design as it is now. Only where there is room for it */
export default function MiniShirt({ garment }: { garment: GarmentContext }) {
  const holder = useRef<HTMLDivElement>(null)
  const [shirt, setShirt] = useState<Shirt3D | null>(null)
  const step = useDesignStore((s) => s.history[s.historyIndex])
  const side = useDesignStore((s) => s.side)
  const hex = garment.color.hex
  const firstHex = useRef(hex)

  useEffect(() => {
    if (!holder.current || !matchMedia("(min-width: 1280px) and (min-height: 720px)").matches) return
    let made: Shirt3D | null = null
    let live = true
    const canvas = document.createElement("canvas")
    canvas.className = "size-full"
    holder.current.append(canvas)
    mountShirt3D(canvas, { hex: firstHex.current, yaw: -0.35, fit: 0.9 })
      .then((s) => {
        if (!live) return s?.destroy()
        made = s
        setShirt(s)
      })
      .catch(() => {}) // a bonus; the editor is complete without it
    return () => {
      live = false
      made?.destroy()
      canvas.remove()
    }
  }, [])

  useEffect(() => shirt?.setColor(hex), [shirt, hex])

  // Turns with the design to the side being worked on
  const facing = useRef<DesignSide>("front")
  useEffect(() => {
    if (!shirt || facing.current === side) return
    facing.current = side
    let turned = 0
    return tween(700, (share) => {
      shirt.turnBy(Math.PI * (share - turned))
      turned = share
    })
  }, [shirt, side])

  const front = step?.front ?? null
  const back = step?.back ?? null
  useEffect(() => {
    if (!shirt) return
    let live = true
    const wait = setTimeout(async () => {
      for (const side of sidesOf(garment)) {
        const layout = layoutForGarment(garment, side)
        const picture = await renderSideOffscreen(side === "front" ? front : back, layout)
        const { canvas } = await placeArtwork(picture, layout)
        if (live) shirt.setArtwork(side, canvas)
      }
    }, SETTLE_MS)
    return () => {
      live = false
      clearTimeout(wait)
    }
    // The garment's measurements never change here, only its colour
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shirt, front, back])

  return (
    <div className="absolute right-6 bottom-4 z-[5] hidden w-40 text-center text-[13px] text-ink-2 [@media(min-width:1280px)_and_(min-height:720px)]:block">
      <div ref={holder} className="h-44 cursor-grab touch-none active:cursor-grabbing" aria-hidden />
      {shirt && t("editor.turn")}
    </div>
  )
}
