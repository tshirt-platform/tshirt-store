"use client"

import { useEffect, useRef, useState } from "react"
import { FlatShirt } from "@/components/product/FlatGarment"
import { tween } from "@/lib/animate"
import { mountShirt3D, type Shirt3D } from "@/lib/shirt3d/shirt"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

interface Props {
  artwork: HTMLCanvasElement | null
  hex: string
  className: string
}

const YAW = -0.28

/** The big shirt. New words arrive while its back is turned; it can be dragged round too */
export function HeroShirt({ artwork, hex, className }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const [shirt, setShirt] = useState<Shirt3D | null>(null)
  const [flat, setFlat] = useState(false)
  const firstHex = useRef(hex)
  const worn = useRef(false)

  useEffect(() => {
    if (!holder.current) return
    let live = true
    let made: Shirt3D | null = null
    const canvas = document.createElement("canvas")
    canvas.className = "size-full"
    holder.current.append(canvas)
    mountShirt3D(canvas, { hex: firstHex.current, yaw: YAW, fit: 0.94 })
      .then((s) => {
        if (!live) return s?.destroy()
        made = s
        if (s) setShirt(s)
        else setFlat(true)
      })
      .catch(() => live && setFlat(true))
    return () => {
      live = false
      made?.destroy()
      canvas.remove()
    }
  }, [])

  useEffect(() => shirt?.setColor(hex), [shirt, hex])

  useEffect(() => {
    if (!shirt || !artwork) return
    if (!worn.current) {
      worn.current = true
      shirt.setArtwork("front", artwork)
      return
    }
    let turned = 0
    let changed = false
    const turn = (t: number) => {
      shirt.turnBy(2 * Math.PI * (t - turned))
      turned = t
      if (changed || t < 0.4) return
      changed = true
      shirt.setArtwork("front", artwork)
    }
    const stop = tween(1100, turn)
    return () => {
      stop()
      turn(1) // whatever interrupts it, the shirt ends up facing us with the last words
    }
  }, [shirt, artwork])

  return (
    <div className={className}>
      <div
        ref={holder}
        role="img"
        aria-label={t("home.hero.shirt")}
        className={cn("size-full cursor-grab touch-pan-y transition-opacity duration-500 active:cursor-grabbing", shirt ? "opacity-100" : "opacity-0")}
      />
      {flat && (
        <FlatShirt hex={hex} className="absolute inset-x-8 top-1/2 -translate-y-1/2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {artwork && <img src={artwork.toDataURL()} alt="" className="w-full" />}
        </FlatShirt>
      )}
    </div>
  )
}
