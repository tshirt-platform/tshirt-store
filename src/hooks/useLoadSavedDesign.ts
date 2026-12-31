"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import type { DesignSide } from "@tshirt-platform/shared"
import { selectItems, useCartStore } from "@/lib/cart/cart.store"
import { lostColor, readDesign } from "@/lib/cart/line-item"
import { droppedMessage } from "@/lib/design/saved-sides"
import { fetchSavedDesign } from "@/lib/design/open-saved"
import { SceneBroken } from "@/lib/canvas/scene-broken"
import { sidesOf } from "@/lib/print/garment"
import { useDesignStore } from "@/lib/store/design.store"

/** Says which side of a saved design the product is no longer printed on, together with whatever else was lost: one message would cover another */
export function tellDropped(dropped: DesignSide[], also: string | null = null): void {
  const { garment } = useDesignStore.getState()
  const message = [garment && droppedMessage(dropped, sidesOf(garment)), also].filter(Boolean).join(" ")
  if (message) toast.warning(message, { duration: 10_000 })
}

/** `gone`: the cart has no such line any more, so another try will not help. `broken`: its file cannot be read */
export type Failure = "gone" | "unreachable" | "broken"

interface Opening {
  /** The design is not on the canvas yet, so nothing may be changed or saved */
  opening: boolean
  failed: Failure | null
}

/**
 * When the editor is opened from the cart, loads that line item's saved design onto the canvas.
 * `wanted` is the line this page was opened for; the store may still hold the garment of the page before.
 */
export function useLoadSavedDesign(wanted: string | null): Opening {
  const canvas = useDesignStore((s) => s.canvas)
  const lineId = useDesignStore((s) => s.garment?.editLineItemId ?? null)
  const [opened, setOpened] = useState<string | null>(null)
  const [failed, setFailed] = useState<Failure | null>(null)

  useEffect(() => {
    if (!canvas || !lineId) return
    // The customer may leave before the design arrives. It must not land on what is open by then
    const leaving = new AbortController()
    const { signal } = leaving

    void (async () => {
      try {
        await useCartStore.getState().restore()
        if (signal.aborted) return
        const line = selectItems(useCartStore.getState()).find((l) => l.id === lineId)
        const design = line ? readDesign(line) : null
        if (!design) return setFailed(useCartStore.getState().cart ? "gone" : "unreachable")
        const { garment } = useDesignStore.getState()
        const color = (garment && lostColor(design, garment.config.colors)) ?? undefined

        const sides = await fetchSavedDesign(design.designs.map((d) => ({ side: d.side, jsonUrl: d.json_url })), signal)
        const dropped = await useDesignStore.getState().loadSides(sides, { color, signal })
        if (signal.aborted) return
        setOpened(lineId)
        tellDropped(dropped)
      } catch (e) {
        if (!signal.aborted) setFailed(e instanceof SceneBroken ? "broken" : "unreachable")
      }
    })()
    return () => {
      leaving.abort()
      setOpened(null)
      setFailed(null)
    }
  }, [canvas, lineId])

  return { opening: wanted !== null && opened !== wanted, failed }
}
