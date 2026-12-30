"use client"

import { useEffect } from "react"
import { changed } from "@/lib/canvas/objects"
import { useDesignStore } from "@/lib/store/design.store"
import { duplicateObject, removeObject, selectObject } from "./useSelection"

const NUDGE: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** Keys only act on the design when no control has the focus, so a key meant for a field never deletes work */
export function useDesignShortcuts(active: boolean) {
  useEffect(() => {
    if (!active) return
    function onKey(e: KeyboardEvent) {
      const { canvas, selectedId, undo, redo } = useDesignStore.getState()
      if (!canvas || !(e.target instanceof HTMLElement)) return
      const key = e.key.toLowerCase()
      const mod = e.metaKey || e.ctrlKey
      const typing = e.target.matches("textarea, input:not([type=range])")
      if (mod && key === "z" && !typing) {
        e.preventDefault()
        void (e.shiftKey ? redo() : undo())
        return
      }
      if (e.key === "Escape") {
        if (typing) e.target.blur()
        else selectObject(null)
        return
      }
      const onDesign = e.target === document.body || e.target.closest("[role=application]") !== null
      const obj = canvas.getActiveObject()
      if (!onDesign || !obj) return
      if (mod && key === "d" && selectedId !== null) {
        e.preventDefault()
        void duplicateObject(selectedId)
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault()
        if (selectedId !== null) return removeObject(selectedId)
        const several = canvas.getActiveObjects()
        canvas.discardActiveObject()
        canvas.remove(...several)
        canvas.requestRenderAll()
        useDesignStore.getState().saveSnapshot()
      } else if (NUDGE[e.key] && obj.selectable) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        obj.set({ left: obj.left + NUDGE[e.key][0] * step, top: obj.top + NUDGE[e.key][1] * step })
        changed(canvas, obj)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [active])
}
