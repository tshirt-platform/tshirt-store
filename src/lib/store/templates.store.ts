import { create } from "zustand"
import type { DesignTemplate } from "@/lib/canvas/templates"

/** The ready-made designs offered for the product in the editor */
export interface OfferedTemplates {
  /** Empty when there are none, or none could be loaded */
  templates: DesignTemplate[]
  /** False when the backend did not answer: the list is empty or an older one */
  current: boolean
}

export const useTemplates = create<OfferedTemplates>()(() => ({ templates: [], current: false }))
