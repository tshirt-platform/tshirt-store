"use client"

import { useCallback, useEffect, useRef, useState } from "react"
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

interface Opening {
  /** The design is not on the canvas yet, so nothing may be changed or saved */
  opening: boolean
  failed: boolean
  retry: () => void
}

/** When the editor is opened from the cart, loads that line item's saved design onto the canvas */
export function useLoadSavedDesign(): Opening {
  const canvas = useDesignStore((s) => s.canvas)
  const lineId = useDesignStore((s) => s.garment?.editLineItemId ?? null)
  const started = useRef<string | null>(null)
  const [opened, setOpened] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => {
    setFailed(false)
    setAttempt((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!canvas || !lineId || started.current === lineId) return
    started.current = lineId

    void (async () => {
      try {
        await useCartStore.getState().restore()
        const line = selectItems(useCartStore.getState()).find((l) => l.id === lineId)
        const design = line ? readDesign(line) : null
        if (!design) throw new Error("Không tìm thấy thiết kế trong giỏ hàng")
        const { garment, setColor } = useDesignStore.getState()
        const color = garment && lostColor(design, garment.config.colors)
        if (color) setColor(color)

        const entries = await Promise.all(
          design.designs.map(async (d) => [d.side, await fetchDesignScene(d.json_url)] as const)
        )
        const dropped = await useDesignStore.getState().loadSides(Object.fromEntries(entries) as SavedSides)
        setOpened(lineId)
        tellDropped(dropped)
      } catch {
        started.current = null
        setFailed(true)
      }
    })()
  }, [canvas, lineId, attempt])

  return { opening: lineId !== null && opened !== lineId, failed, retry }
}
