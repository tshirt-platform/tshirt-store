"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import type { DesignSide } from "@tshirt-platform/shared"
import { collectSides, EMPTY_DESIGN_MESSAGE } from "@/lib/design/collect"
import type { SideExport } from "@/lib/design/save"
import { friendlyError } from "@/lib/errors"
import { fetchMockups } from "@/lib/mockup/api"
import { placeArtwork, type PlacedArtwork } from "@/lib/mockup/artwork"
import { MockupRenderer } from "@/lib/mockup/renderer"
import type { MockupsBySide } from "@/lib/mockup/types"
import { layoutForGarment, sidesOf } from "@/lib/print/garment"
import { useDesignStore } from "@/lib/store/design.store"

/** Editor units to pixels for the preview's artwork; the print file has its own */
const ARTWORK_SCALE = 1.5
const SMALL_SCREEN = 900
const [PHONE_PHOTO_WIDTH, FULL_PHOTO_WIDTH] = [1200, 1800]

export interface Preview {
  sides: SideExport[]
  mockups: MockupsBySide
  artwork: Record<DesignSide, PlacedArtwork>
  /** Null when the browser cannot draw the photos; pictures then come from the server */
  renderer: MockupRenderer | null
}

export type PreviewState = { phase: "closed" | "loading" } | { phase: "ready"; preview: Preview }

/** Leaves the editor for the preview: the design as pictures, and the photos to put it on */
export function usePreview() {
  const [state, setState] = useState<PreviewState>({ phase: "closed" })
  const renderer = useRef<MockupRenderer | null>(null)

  /** Goes up when the preview is closed, so that one still being made does not come up afterwards */
  const closings = useRef(0)

  const close = useCallback(() => {
    closings.current += 1
    renderer.current?.dispose()
    renderer.current = null
    setState({ phase: "closed" })
  }, [])
  useEffect(() => close, [close])

  const open = useCallback(async () => {
    const { garment } = useDesignStore.getState()
    if (!garment) return
    const before = closings.current
    const closed = () => closings.current !== before
    try {
      const sides = await collectSides(ARTWORK_SCALE)
      if (!sides || closed()) return
      if (sides.length === 0) {
        toast.error(EMPTY_DESIGN_MESSAGE)
        return
      }
      setState({ phase: "loading" })
      const printed = sidesOf(garment)
      const place = (side: DesignSide) =>
        placeArtwork(sides.find((s) => s.side === side)?.png ?? null, printed.includes(side) ? layoutForGarment(garment, side) : null)
      const [mockups, front, back] = await Promise.all([fetchMockups(garment.config.mockups), place("front"), place("back")])
      if (closed()) return

      renderer.current?.dispose()
      renderer.current = null
      if (mockups.front.length + mockups.back.length > 0) {
        const lost = () => setState((s) => (s.phase === "ready" ? { ...s, preview: { ...s.preview, renderer: null } } : s))
        renderer.current = MockupRenderer.create(window.innerWidth < SMALL_SCREEN ? PHONE_PHOTO_WIDTH : FULL_PHOTO_WIDTH, lost)
        renderer.current?.setArtwork("front", front.canvas)
        renderer.current?.setArtwork("back", back.canvas)
      }
      setState({ phase: "ready", preview: { sides, mockups, artwork: { front, back }, renderer: renderer.current } })
    } catch (e) {
      if (closed()) return
      toast.error(friendlyError(e, "Không thể tạo bản xem trước"))
      close()
    }
  }, [close])

  return { state, open, close }
}
