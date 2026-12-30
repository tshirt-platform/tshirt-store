"use client"

import { useEffect, type RefObject } from "react"
import { changed, setScale } from "@/lib/canvas/objects"
import { useDesignStore } from "@/lib/store/design.store"

const spread = ([a, b]: TouchList) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
const slope = ([a, b]: TouchList) => (Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) * 180) / Math.PI

/** Two fingers size and turn the selected object, wherever on the shirt they land */
export function usePinch(area: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = area.current
    if (!el) return
    let start: { distance: number; slope: number; scale: number; angle: number } | null = null
    const active = () => {
      const obj = useDesignStore.getState().canvas?.getActiveObject()
      return obj?.selectable ? obj : undefined
    }

    const begin = (e: TouchEvent) => {
      const obj = active()
      if (e.touches.length !== 2 || !obj) return
      start = { distance: Math.max(20, spread(e.touches)), slope: slope(e.touches), scale: obj.scaleX, angle: obj.angle }
      e.stopImmediatePropagation()
    }
    const move = (e: TouchEvent) => {
      const { canvas } = useDesignStore.getState()
      const obj = active()
      if (!start || e.touches.length !== 2 || !canvas || !obj) return
      e.preventDefault()
      e.stopImmediatePropagation() // the first finger alone would drag the object along
      const centre = obj.getCenterPoint()
      const angle = start.angle + slope(e.touches) - start.slope
      const straight = Math.round(angle / 90) * 90
      setScale(obj, (start.scale * spread(e.touches)) / start.distance)
      obj.set({ angle: Math.abs(angle - straight) < 5 ? straight : angle })
      obj.setPositionByOrigin(centre, "center", "center")
      changed(canvas, obj, false)
    }
    const end = (e: TouchEvent) => {
      const { canvas } = useDesignStore.getState()
      if (!start || e.touches.length > 1) return
      start = null
      const obj = active()
      if (canvas && obj) changed(canvas, obj)
    }

    // On the window and before Fabric, which listens on the document
    const options = { capture: true, passive: false }
    el.addEventListener("touchstart", begin, options)
    window.addEventListener("touchmove", move, options)
    window.addEventListener("touchend", end, options)
    return () => {
      el.removeEventListener("touchstart", begin, options)
      window.removeEventListener("touchmove", move, options)
      window.removeEventListener("touchend", end, options)
    }
  }, [area])
}
