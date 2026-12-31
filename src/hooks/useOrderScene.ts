"use client"

import { useEffect, useRef, useState, type RefObject } from "react"
import type { TrackedItem } from "@/lib/orders/api"
import { loadOutfits } from "@/lib/orders/artwork"
import { hasWebGL2, wipeOver } from "@/lib/workshop/browser"
import { viewFor } from "@/lib/workshop/order/plan"
import type { OrderPlayer } from "@/lib/workshop/order/player"

export type OrderSceneState = "waiting" | "playing" | "unavailable"

interface Options {
  holder: RefObject<HTMLDivElement | null>
  wipe: RefObject<HTMLDivElement | null>
  items: TrackedItem[]
  step: number
  approved: boolean
}

/** Loads the 3D print shop and keeps it on the step being looked at */
export function useOrderScene({ holder, wipe, items, step, approved }: Options): OrderSceneState {
  const [state, setState] = useState<OrderSceneState>("waiting")
  const [player, setPlayer] = useState<OrderPlayer | null>(null)
  const start = useRef({ step, approved })
  const signature = JSON.stringify(items.map((i) => [i.designs, i.garment]))

  useEffect(() => {
    const target = holder.current
    if (!target) return
    let live = true
    let made: OrderPlayer | null = null
    void (async () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || !hasWebGL2()) return setState("unavailable")
      try {
        const { playOrder } = await import("@/lib/workshop/order/player")
        if (!live) return
        const { step, approved } = start.current
        made = await playOrder(target, viewFor(step, approved), (change) => wipeOver(wipe.current, change))
        if (!live) return made.destroy()
        setPlayer(made)
        setState("playing")
      } catch (e) {
        console.error("[order scene]", e)
        if (live) setState("unavailable")
      }
    })()
    return () => {
      live = false
      made?.destroy()
    }
  }, [holder, wipe])

  useEffect(() => player?.show(viewFor(step, approved)), [player, step, approved])

  useEffect(() => {
    if (!player) return
    let live = true
    const bought = JSON.parse(signature) as [TrackedItem["designs"], TrackedItem["garment"]][]
    void loadOutfits(bought.map(([designs, garment]) => ({ designs, garment }))).then((outfits) => {
      if (live && outfits.length > 0) player.wear(outfits)
    })
    return () => {
      live = false
    }
  }, [player, signature])

  return state
}
