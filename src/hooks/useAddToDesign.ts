"use client"

import { toast } from "sonner"
import { addFile, addSentence, addTemplate, addText, type Easel } from "@/lib/canvas/add"
import { TEXT_FIELD_ID } from "@/lib/canvas/interaction"
import { TEMPLATES, type DesignTemplate } from "@/lib/canvas/templates"
import { friendlyError } from "@/lib/errors"
import { useDesignStore } from "@/lib/store/design.store"

async function onEasel(work: (easel: Easel) => Promise<void>): Promise<void> {
  const { canvas, layout, garment } = useDesignStore.getState()
  if (!canvas || !layout || !garment) return
  try {
    await work({ canvas, layout, color: garment.color })
  } catch (e) {
    toast.error(friendlyError(e, "Không thêm được vào thiết kế"))
  }
}

const actions = {
  addPicture: (file: File) => onEasel((easel) => addFile(easel, file)),
  addReady: (template: DesignTemplate) => onEasel((easel) => addTemplate(easel, template)),
  addWords: () =>
    onEasel(async (easel) => {
      await addText(easel)
      // The panel with the field appears with the selection
      requestAnimationFrame(() => {
        const field = document.getElementById(TEXT_FIELD_ID)
        if (field instanceof HTMLTextAreaElement) field.select()
      })
    }),
}

/** Starts with what a link brought along: ?text= from the home page, or ?template=. False when it brought nothing */
export function startFromLink(): boolean {
  const url = new URL(window.location.href)
  const text = url.searchParams.get("text")?.trim()
  const template = TEMPLATES.find((t) => t.id === url.searchParams.get("template"))
  if (!text && !template) return false
  // Once only: a reload should not add it again
  url.searchParams.delete("text")
  url.searchParams.delete("template")
  window.history.replaceState(null, "", url)
  void onEasel((easel) => (template ? addTemplate(easel, template) : addSentence(easel, text ?? "")))
  return true
}

/** Everything that puts something new on the shirt */
export const useAddToDesign = () => actions
