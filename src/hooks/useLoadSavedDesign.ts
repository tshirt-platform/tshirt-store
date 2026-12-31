"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import type { DesignSide } from "@tshirt-platform/shared"
import { selectItems, useCartStore } from "@/lib/cart/cart.store"
import { lostColor, readDesign } from "@/lib/cart/line-item"
import { droppedMessage, type SavedSides } from "@/lib/design/saved-sides"
import { fetchDesignScene } from "@/lib/design/upload"
import { sidesOf } from "@/lib/print/garment"
import { useDesignStore } from "@/lib/store/design.store"

/** Says which side of a saved design the product is no longer printed on */
export function tellDropped(dropped: DesignSide[]): void {
  const { garment } = useDesignStore.getState()
  const message = garment && droppedMessage(dropped, sidesOf(garment))
  if (message) toast.warning(message, { duration: 10_000 })
}

/** `gone`: the cart has no such line any more, so another try will not help */
export type Failure = "gone" | "unreachable"

interface Opening {
  /** The design is not on the canvas yet, so nothing may be changed or saved */
  opening: boolean
  failed: Failure | null
  retry: () => void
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
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => {
    setFailed(null)
    setAttempt((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!canvas || !lineId) return
    // The customer may leave before the design arrives. It must not land on what is open by then
    let left = false

    void (async () => {
      try {
        await useCartStore.getState().restore()
        if (left) return
        const line = selectItems(useCartStore.getState()).find((l) => l.id === lineId)
        const design = line ? readDesign(line) : null
        if (!design) return setFailed(useCartStore.getState().cart ? "gone" : "unreachable")
        const { garment, setColor } = useDesignStore.getState()
        const color = garment && lostColor(design, garment.config.colors)
        if (color) setColor(color)

        const entries = await Promise.all(
          design.designs.map(async (d) => [d.side, await fetchDesignScene(d.json_url)] as const)
        )
        if (left) return
        const dropped = await useDesignStore.getState().loadSides(Object.fromEntries(entries) as SavedSides)
        if (left) return
        setOpened(lineId)
        tellDropped(dropped)
      } catch {
        if (!left) setFailed("unreachable")
      }
    })()
    return () => {
      left = true
      setOpened(null)
      setFailed(null)
    }
  }, [canvas, lineId, attempt])

  return { opening: wanted !== null && opened !== wanted, failed, retry }
}
