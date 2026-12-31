import { create } from "zustand"
import type { DesignTemplate } from "@/lib/canvas/templates"

/** The ready-made designs offered for the product in the editor. Empty when there are none, or none could be loaded */
export const useTemplates = create<{ templates: DesignTemplate[] }>()(() => ({ templates: [] }))
