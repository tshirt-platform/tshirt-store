import { create } from "zustand"
import type { GarmentColor } from "@tshirt-platform/shared"

interface HomeShirtState {
  color: GarmentColor | null
  artwork: HTMLCanvasElement | null
  wear: (color: GarmentColor, artwork: HTMLCanvasElement) => void
}

/** The shirt made at the top of the landing page, for the sections further down that carry it on */
export const useHomeShirt = create<HomeShirtState>()((set) => ({
  color: null,
  artwork: null,
  wear: (color, artwork) => set({ color, artwork }),
}))
