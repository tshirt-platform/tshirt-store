import { serverWide } from "@/lib/server-wide"
import { DEFAULT_DESIGN } from "./design-defaults"

export interface Ink {
  name: string
  /** In capitals, as scenes keep it */
  hex: string
}

export interface OfferedFont {
  /** The `label` of one of DESIGN_FONTS */
  id: string
  name: string
  on: boolean
}

/** What customers are offered in the editor and on the home page. Saved designs carry their own colours and fonts */
export interface DesignSettings {
  inks: Ink[]
  fonts: OfferedFont[]
  defaultFont: string
  /** The T-shirt of the home page; null when the store may choose */
  productId: string | null
  /** How many of its colours the home page shows */
  homeColors: number
}

// Kept like the texts, and replaced together with them: code outside of components asks for it too
const kept = serverWide<{ now: DesignSettings }>("design", () => ({ now: DEFAULT_DESIGN }))

export const setDesignSettings = (design: DesignSettings): void => {
  kept.now = design
}

/** Ask while drawing or doing something, never when a module loads */
export const designSettings = (): DesignSettings => kept.now
