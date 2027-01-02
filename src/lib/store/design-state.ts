import type { Canvas } from "fabric"
import type { CartLineItemMetadata, DesignSide, GarmentColor } from "@tshirt-platform/shared"
import type { ObjectInfo } from "@/lib/canvas/objects"
import type { SavedSides } from "@/lib/design/saved-sides"
import type { EditorLayout } from "@/lib/print/editor-layout"
import type { GarmentContext } from "@/lib/print/garment"
import type { History } from "./design-history"

export interface DesignStoreState extends History {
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
  /** Grows with every design begun or opened, so late work can tell whether its design is still the one in view */
  designNo: number
  /** The draft on the canvas: opened from it, or last saved as it */
  draftId: string | null
  setSavedDesign: (design: CartLineItemMetadata | null) => void
  setCanvas: (canvas: Canvas | null) => void
  setGarment: (garment: GarmentContext) => void
  setColor: (color: GarmentColor) => void
  setSize: (size: string) => void
  setQuantity: (quantity: number) => void
  /** Several sizes at once; null goes back to one */
  setCounts: (counts: Record<string, number> | null) => void
  setSide: (side: DesignSide) => Promise<void>
  setMoving: (moving: boolean, centred?: boolean) => void
  /** Re-reads the canvas after something on it changed */
  refresh: () => void
  /** Puts a saved design on the canvas, one JSON per side, or changes nothing when that fails or is called off. Returns the sides left out: the product is no longer printed there */
  loadSides: (sides: SavedSides, options?: { color?: GarmentColor; signal?: AbortSignal }) => Promise<DesignSide[]>
  /** Takes everything off both sides. One step back brings it all back */
  startAfresh: () => Promise<void>
  /** Stores the current side's objects so both sides can be exported together */
  commitSide: () => void
  saveSnapshot: () => void
  /** Runs an export while no other scene can come onto the canvas */
  exportAlone: <T>(run: () => Promise<T>) => Promise<T>
  undo: () => Promise<void>
  redo: () => Promise<void>
}
