"use client"

import { useEffect, useRef, useState, type RefObject } from "react"
import { blankShirts, printedShirts, type Bought } from "@/lib/orders/artwork"
import { hasWebGL2, wipeOver } from "@/lib/workshop/browser"
import { viewFor } from "@/lib/workshop/order/plan"
import type { OrderPlayer } from "@/lib/workshop/order/player"

export type OrderSceneState = "waiting" | "playing" | "unavailable"

interface Options {
  holder: RefObject<HTMLDivElement | null>
  wipe: RefObject<HTMLDivElement | null>
  items: Bought[]
  step: number
  approved: boolean
  paused: boolean
}

/** Loads the 3D print shop and keeps it on the step being looked at */
export function useOrderScene({ holder, wipe, items, step, approved, paused }: Options): OrderSceneState {
  const [state, setState] = useState<OrderSceneState>("waiting")
  const [player, setPlayer] = useState<OrderPlayer | null>(null)
  const start = useRef({ step, approved })
  const signature = JSON.stringify(items)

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

  useEffect(() => player?.pause(paused), [player, paused])

  useEffect(() => {
    if (!player) return
    let live = true
    const bought = JSON.parse(signature) as Bought[]
    player.wear(blankShirts(bought))
    void printedShirts(bought).then((shirts) => live && player.wear(shirts))
    return () => {
      live = false
    }
  }, [player, signature])

  return state
}
