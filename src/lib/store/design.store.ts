import { create } from "zustand"
import type { CartLineItemMetadata, DesignSide, GarmentColor } from "@tshirt-platform/shared"
import type { Canvas } from "fabric"
import { setGuides } from "@/lib/canvas/constraints"
import { describe, idOf, userObjects, type ObjectInfo } from "@/lib/canvas/objects"
import { applyScene, dyeCanvas, restoreCanvas, serializeCanvas } from "@/lib/canvas/scene"
import type { EditorLayout } from "@/lib/print/editor-layout"
import { clampQuantity, layoutForGarment, sidesOf, withColor, withSize, type GarmentContext } from "@/lib/print/garment"
import { sortSides } from "@/lib/design/saved-sides"
import { pushSnapshot, type History, type Snapshot } from "./design-history"

interface DesignStoreState extends History {
  canvas: Canvas | null
  garment: GarmentContext | null
  layout: EditorLayout | null
  side: DesignSide
  frontJson: string | null
  backJson: string | null
  /** The customer's objects on this side, bottom first */
  objects: ObjectInfo[]
  selectedId: number | null
  /** The sides are passing over the canvas one by one to be exported */
  exporting: boolean
  /** Something is being dragged, scaled or turned right now */
  moving: boolean
  savedDesign: CartLineItemMetadata | null
  /** The draft on the canvas: opened from it, or last saved as it */
  draftId: string | null
  setSavedDesign: (design: CartLineItemMetadata | null) => void
  setCanvas: (canvas: Canvas | null) => void
  setGarment: (garment: GarmentContext) => void
  setColor: (color: GarmentColor) => void
  setSize: (size: string) => void
  setQuantity: (quantity: number) => void
  setSide: (side: DesignSide) => Promise<void>
  setMoving: (moving: boolean, centred?: boolean) => void
  /** Re-reads the canvas after something on it changed */
  refresh: () => void
  /** Puts a saved design on the canvas, one JSON per side. Returns the sides left out: the product is no longer printed there */
  loadSides: (sides: Partial<Record<DesignSide, string>>) => Promise<DesignSide[]>
  /** Stores the current side's objects so both sides can be exported together */
  commitSide: () => void
  saveSnapshot: () => void
  /** Runs an export while no other scene can come onto the canvas */
  exportAlone: <T>(run: () => Promise<T>) => Promise<T>
  undo: () => Promise<void>
  redo: () => Promise<void>
}

const EMPTY = { objects: [], selectedId: null, moving: false, history: [], historyIndex: -1, frontJson: null, backJson: null }

export const useDesignStore = create<DesignStoreState>((set, get) => {
  // Loading a scene takes a moment; a second click waits for the first instead of mixing two scenes
  let queue: Promise<unknown> = Promise.resolve()
  let loading = 0
  function show<T>(run: () => Promise<T>): Promise<T> {
    loading++
    const task = queue.then(run).finally(() => {
      loading--
      get().refresh()
    })
    queue = task.catch(() => undefined)
    return task
  }

  function snapshot(): void {
    const { canvas, garment } = get()
    if (!canvas || !garment) return
    get().commitSide()
    const { frontJson, backJson, side } = get()
    const step: Snapshot = { front: frontJson, back: backJson, side, color: garment.color }
    set(pushSnapshot(get(), step))
  }

  async function draw(json: string | null, side: DesignSide, color: GarmentColor): Promise<void> {
    const { canvas, garment } = get()
    if (!canvas || !garment) return
    const layout = layoutForGarment(garment, side)
    canvas.discardActiveObject()
    set({ side, layout })
    if (json) return restoreCanvas(canvas, json, layout, color)
    canvas.remove(...canvas.getObjects())
    return applyScene(canvas, layout, color)
  }

  function jump(step: -1 | 1): Promise<void> {
    return show(async () => {
      const { history, historyIndex, garment } = get()
      const target = history[historyIndex + step]
      if (!garment || !target) return
      const color = garment.editLineItemId ? garment.color : target.color
      // Undoing work on the back shows the back, where that work was
      const side = step < 0 ? history[historyIndex].side : target.side
      set({ historyIndex: historyIndex + step, frontJson: target.front, backJson: target.back, garment: withColor(garment, color) })
      await draw(side === "front" ? target.front : target.back, side, color)
    })
  }

  return {
    canvas: null,
    garment: null,
    layout: null,
    side: "front",
    ...EMPTY,
    exporting: false,
    savedDesign: null,
    draftId: null,
    setSavedDesign: (design) => set({ savedDesign: design }),
    setCanvas: (canvas) => set({ canvas }),

    setGarment: (garment) => {
      const [side] = sidesOf(garment)
      set({ garment, layout: layoutForGarment(garment, side), side, ...EMPTY, savedDesign: null, draftId: null })
    },

    setColor: (color) => {
      const { canvas, garment } = get()
      if (!garment) return
      set({ garment: withColor(garment, color) })
      if (!canvas) return
      dyeCanvas(canvas, color.hex, true)
      setGuides(canvas, { frame: false, centre: false, onDark: color.is_dark })
      get().refresh()
      get().saveSnapshot()
    },

    setSize: (size) => set(({ garment }) => (garment ? { garment: withSize(garment, size) } : {})),
    setQuantity: (quantity) =>
      set(({ garment }) => (garment ? { garment: { ...garment, quantity: clampQuantity(quantity) } } : {})),

    setSide: (side) =>
      show(async () => {
        const { canvas, garment, side: from } = get()
        if (!canvas || !garment || side === from || !sidesOf(garment).includes(side)) return
        get().commitSide()
        await draw(side === "front" ? get().frontJson : get().backJson, side, garment.color)
      }),

    setMoving: (moving, centred = false) => {
      const { canvas, garment } = get()
      if (canvas && garment) setGuides(canvas, { frame: moving, centre: moving && centred, onDark: garment.color.is_dark })
      if (get().moving !== moving) set({ moving })
    },

    refresh: () => {
      const { canvas, layout, garment } = get()
      if (!canvas || !layout || !garment || loading > 0) return
      const active = canvas.getActiveObjects()
      set({
        objects: userObjects(canvas).map((o) => describe(o, layout, garment.color.hex)),
        selectedId: active.length === 1 ? idOf(active[0]) : null,
      })
    },

    loadSides: (saved) => {
      const asked = get().canvas
      return show(async () => {
        const { canvas, garment } = get()
        if (!canvas || canvas !== asked || !garment) return []
        const { sides, dropped, first } = sortSides(saved, sidesOf(garment))
        if (!first) return dropped
        set({ frontJson: sides.front ?? null, backJson: sides.back ?? null, history: [], historyIndex: -1 })
        await draw(sides[first] ?? null, first, garment.color)
        if (get().canvas === asked) snapshot()
        return dropped
      })
    },

    commitSide: () => {
      const { canvas, side } = get()
      if (!canvas) return
      const json = serializeCanvas(canvas)
      set(side === "front" ? { frontJson: json } : { backJson: json })
    },

    // While a scene is loading, the canvas may hold the other side
    saveSnapshot: () => (loading > 0 ? void show(async () => snapshot()) : snapshot()),

    exportAlone: (run) => {
      set({ exporting: true })
      return show(run).finally(() => {
        set({ exporting: false })
        // A colour picked meanwhile was painted over when the design came back
        const { canvas, garment } = get()
        if (canvas && garment) dyeCanvas(canvas, garment.color.hex, false)
      })
    },

    undo: () => jump(-1),
    redo: () => jump(1),
  }
})
