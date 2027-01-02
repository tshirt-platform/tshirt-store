import { create } from "zustand"
import type { DesignSide, GarmentColor } from "@tshirt-platform/shared"
import { setGuides } from "@/lib/canvas/constraints"
import { describe, idOf, userObjects } from "@/lib/canvas/objects"
import { applyScene, dyeCanvas, restoreCanvas, serializeCanvas } from "@/lib/canvas/scene"
import { InternalError } from "@/lib/internal-error"
import { clampQuantity, layoutForGarment, sidesOf, withColor, withSize } from "@/lib/print/garment"
import { sortSides } from "@/lib/design/saved-sides"
import { pushSnapshot, type Snapshot } from "./design-history"
import type { DesignStoreState } from "./design-state"
import { createTurns } from "./turns"

const EMPTY = { objects: [], selectedId: null, moving: false, history: [], historyIndex: -1, frontJson: null, backJson: null }

export const useDesignStore = create<DesignStoreState>((set, get) => {
  // Each canvas has its own, so nothing left over from the last editor can hold up this one
  const newTurns = () => createTurns(() => get().refresh())
  let turns = newTurns()
  const show = (run: () => Promise<void>) => turns.take(run, () => undefined)

  function snapshot(): void {
    const { canvas, garment } = get()
    if (!canvas || !garment) return
    get().commitSide()
    const { frontJson, backJson, side } = get()
    const step: Snapshot = { front: frontJson, back: backJson, side, color: garment.color }
    set(pushSnapshot(get(), step))
  }

  async function draw(json: string | null, side: DesignSide, color: GarmentColor, signal?: AbortSignal): Promise<void> {
    const { canvas, garment } = get()
    if (!canvas || !garment) return
    const layout = layoutForGarment(garment, side)
    canvas.discardActiveObject()
    set({ side, layout })
    if (json) return restoreCanvas(canvas, json, layout, color, signal)
    canvas.remove(...canvas.getObjects())
    return applyScene(canvas, layout, color, signal)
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
    designNo: 0,
    draftId: null,
    setSavedDesign: (design) => set({ savedDesign: design }),
    setCanvas: (canvas) => {
      if (canvas === get().canvas) return
      turns.close()
      turns = newTurns()
      set({ canvas, exporting: false })
    },

    setGarment: (garment) => {
      const [side] = sidesOf(garment)
      set({ garment, layout: layoutForGarment(garment, side), side, ...EMPTY, savedDesign: null, draftId: null, designNo: get().designNo + 1 })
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

    setCounts: (counts) => set(({ garment }) => (garment ? { garment: { ...garment, counts } } : {})),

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
      if (!canvas || !layout || !garment || turns.busy()) return
      const active = canvas.getActiveObjects()
      set({
        objects: userObjects(canvas).map((o) => describe(o, layout, garment.color.hex)),
        selectedId: active.length === 1 ? idOf(active[0]) : null,
      })
    },

    loadSides: (saved, { color, signal } = {}) => {
      const asked = get().canvas
      const open = async (): Promise<DesignSide[]> => {
        const { canvas, garment } = get()
        if (!canvas || !garment) return []
        const { sides, dropped, first } = sortSides(saved, sidesOf(garment))
        if (!first) return dropped
        get().commitSide()
        const { side, frontJson, backJson, history, historyIndex } = get()
        const worn = withColor(garment, color ?? garment.color)
        set({ garment: worn, frontJson: sides.front ?? null, backJson: sides.back ?? null, history: [], historyIndex: -1 })
        try {
          await draw(sides[first] ?? null, first, worn.color, signal)
          signal?.throwIfAborted()
        } catch (e) {
          // Half of a design is worse than none: the other side or the cloth colour would go to print unseen
          if (get().canvas === asked) {
            set({ garment, frontJson, backJson, history, historyIndex })
            await draw(side === "front" ? frontJson : backJson, side, garment.color)
          }
          throw e
        }
        if (get().canvas !== asked) return dropped
        set({ designNo: get().designNo + 1 })
        snapshot()
        return dropped
      }
      return turns.take(open, () => [], signal)
    },

    startAfresh: () =>
      show(async () => {
        const { canvas, garment } = get()
        if (!garment) return
        set({ frontJson: null, backJson: null, draftId: null, designNo: get().designNo + 1 })
        await draw(null, sidesOf(garment)[0], garment.color)
        if (get().canvas === canvas) snapshot()
      }),

    commitSide: () => {
      const { canvas, side } = get()
      if (!canvas) return
      const json = serializeCanvas(canvas)
      set(side === "front" ? { frontJson: json } : { backJson: json })
    },

    // While a scene is loading, the canvas may hold the other side
    saveSnapshot: () => (turns.busy() ? void show(async () => snapshot()) : snapshot()),

    exportAlone: (run) => {
      const asked = get().canvas
      const missed = () => {
        throw new InternalError("The editor was closed")
      }
      set({ exporting: true })
      return turns.take(run, missed).finally(() => {
        const { canvas, garment } = get()
        if (canvas !== asked) return
        set({ exporting: false })
        // A colour picked meanwhile was painted over when the design came back
        if (canvas && garment) dyeCanvas(canvas, garment.color.hex, false)
      })
    },

    undo: () => jump(-1),
    redo: () => jump(1),
  }
})
