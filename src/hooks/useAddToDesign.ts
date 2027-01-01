"use client"

import { toast } from "sonner"
import { addDrawnPicture, addFile, addSentence, addTemplate, addText, type Easel } from "@/lib/canvas/add"
import { TEXT_FIELD_ID } from "@/lib/canvas/interaction"
import type { DesignTemplate } from "@/lib/canvas/templates"
import { friendlyError } from "@/lib/errors"
import { useDesignStore } from "@/lib/store/design.store"
import { useTemplates } from "@/lib/store/templates.store"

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
  addDrawn: (picture: Blob, about: string) => onEasel((easel) => addDrawnPicture(easel, picture, about)),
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
  const wanted = url.searchParams.get("template")
  const { templates, current } = useTemplates.getState()
  const template = templates.find((t) => t.id === wanted)
  if (!text && !wanted) return false
  if (!text && !template && !current) {
    // It may well be there: the address keeps it, so that a reload tries again
    toast("Chưa tải được mẫu trong đường link này. Hãy tải lại trang để thử lần nữa.", {
      id: "template-link",
      duration: 20_000,
      action: { label: "Tải lại", onClick: () => window.location.reload() },
    })
    return false
  }
  // Once only: a reload should not add it again
  url.searchParams.delete("text")
  url.searchParams.delete("template")
  window.history.replaceState(null, "", url)
  if (!text && !template) {
    // An old link: the shop has put the template away, or no longer offers it for this product
    toast("Không mở được mẫu trong đường link này. Bạn vẫn có thể tự thiết kế hoặc chọn mẫu khác.")
    return false
  }
  void onEasel((easel) => (template ? addTemplate(easel, template) : addSentence(easel, text ?? "")))
  return true
}

/** Everything that puts something new on the shirt */
export const useAddToDesign = () => actions
