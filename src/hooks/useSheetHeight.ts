"use client"

import { useEffect, type RefObject } from "react"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { WIDE } from "./useEditorCamera"

/** Tells the camera how much of a phone screen this bottom sheet takes */
export function useSheetHeight(sheet: RefObject<HTMLElement | null>, open: boolean): void {
  useEffect(() => {
    const el = sheet.current
    if (!open || !el) return
    const { setSheetHeight } = useEditorUi.getState()
    const resized = new ResizeObserver(() => {
      const box = el.getBoundingClientRect()
      setSheetHeight(window.innerWidth < WIDE ? Math.round(window.innerHeight - box.top) : 0)
    })
    resized.observe(el)
    return () => {
      resized.disconnect()
      setSheetHeight(0)
    }
  }, [sheet, open])
}
