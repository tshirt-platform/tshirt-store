"use client"

import type { FabricObject } from "fabric"
import { bringInside, changed, findObject, mendInk, setWidthCm, shiftObject, typedInPanel } from "@/lib/canvas/objects"
import { STYLE_PROPS } from "@/lib/canvas/lettering-paint"
import type { EditorLayout } from "@/lib/print/editor-layout"
import type { Problem } from "@/lib/design/problems"
import { useDesignStore } from "@/lib/store/design.store"

/** Changes one object by id. `done: false` is for the steps in between, while a slider is dragged */
export function editObject(id: number, change: (obj: FabricObject, layout: EditorLayout) => void, done = true): void {
  const { canvas, layout } = useDesignStore.getState()
  const obj = canvas && findObject(canvas, id)
  if (!canvas || !layout || !obj) return
  change(obj, layout)
  changed(canvas, obj, done)
}

export function removeObject(id: number): void {
  const { canvas, saveSnapshot } = useDesignStore.getState()
  const obj = canvas && findObject(canvas, id)
  if (!canvas || !obj) return
  // Text left empty goes after something else may have been picked
  if (canvas.getActiveObjects().includes(obj)) canvas.discardActiveObject()
  canvas.remove(obj)
  canvas.requestRenderAll()
  saveSnapshot()
}

export async function duplicateObject(id: number): Promise<void> {
  const { canvas, layout } = useDesignStore.getState()
  const obj = canvas && findObject(canvas, id)
  if (!canvas || !layout || !obj) return
  const copy = await obj.clone(["label", "vector", "drawn", "fills", ...STYLE_PROPS])
  typedInPanel(copy)
  const step = Math.min(40, layout.height / 12)
  copy.set({ left: copy.left + step, top: copy.top + step })
  canvas.add(copy)
  canvas.setActiveObject(copy)
  changed(canvas, copy)
}

export function stackObject(id: number, step: 1 | -1): void {
  const { canvas } = useDesignStore.getState()
  const obj = canvas && findObject(canvas, id)
  if (canvas && obj && shiftObject(canvas, obj, step)) changed(canvas, obj)
}

export function selectObject(id: number | null): void {
  const { canvas } = useDesignStore.getState()
  if (!canvas) return
  const obj = id === null ? undefined : findObject(canvas, id)
  if (obj?.selectable && obj.visible) canvas.setActiveObject(obj)
  else canvas.discardActiveObject()
  canvas.requestRenderAll()
}

/** Repairs what firstProblem found */
export function repair(problem: Problem): void {
  const { garment, objects, setColor } = useDesignStore.getState()
  if (!garment) return
  if (problem.color) return setColor(problem.color)
  selectObject(null)
  for (const id of problem.ids) {
    const sharpCm = objects.find((o) => o.id === id)?.sharpCm
    editObject(id, (obj, layout) => {
      if (problem.kind === "outside") bringInside(obj, layout)
      else if (problem.kind === "fades") mendInk(obj, garment.color)
      else if (problem.kind === "thin" && problem.grow) {
        setWidthCm(obj, (objects.find((o) => o.id === id)?.widthCm ?? 0) * problem.grow, layout)
        bringInside(obj, layout)
      } else if (sharpCm) setWidthCm(obj, sharpCm, layout)
    })
  }
}
