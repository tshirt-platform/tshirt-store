"use client"

import { useEffect, useRef, type RefObject } from "react"
import { aimCamera, isSmallFrame, type Framing } from "@/lib/canvas/camera"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"

/** Same as the lg breakpoint, where panels move from the bottom to the sides */
export const WIDE = 1024
/** From here the centred shirt clears the controls on its right by itself */
const ROOMY = 1440

/** Keeps the shirt in the part of the screen that no bar or panel covers */
export function useEditorCamera(area: RefObject<HTMLElement | null>): void {
  const canvas = useDesignStore((s) => s.canvas)
  const layout = useDesignStore((s) => s.layout)
  const { panel, wholeShirt, sheetHeight } = useEditorUi()
  const aimed = useRef<unknown>(null)

  useEffect(() => {
    const el = area.current
    if (!canvas || !layout || !el) return
    const framing = (): Framing => {
      const width = el.clientWidth
      if (width < WIDE) {
        return { closeUp: !wholeShirt, insets: { left: 0, right: 0, top: 60, bottom: Math.max(sheetHeight, 140) } }
      }
      // Room for the controls is kept before anything is selected: a shirt that slides away
      // under the pointer as a drag starts is hard to work on
      const tight = panel !== null || width < ROOMY
      const left = panel ? 410 : tight ? 110 : 0
      return { closeUp: !wholeShirt && isSmallFrame(layout), insets: { left, right: tight ? 330 : 0, top: 68, bottom: 96 } }
    }
    aimCamera(canvas, layout, framing(), aimed.current === canvas)
    aimed.current = canvas

    const resized = new ResizeObserver(() => {
      if (el.clientWidth === 0) return // hidden behind the preview
      if (canvas.getWidth() === el.clientWidth && canvas.getHeight() === el.clientHeight) return
      canvas.setDimensions({ width: el.clientWidth, height: el.clientHeight })
      aimCamera(canvas, layout, framing(), false)
    })
    resized.observe(el)
    return () => resized.disconnect()
  }, [area, canvas, layout, panel, wholeShirt, sheetHeight])
}
