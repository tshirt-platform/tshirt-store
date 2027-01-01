"use client"

import { useEffect } from "react"
import { toast } from "sonner"
import { drawPictures, findPictures } from "@/lib/ai-pictures/draw"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"

/** Drawing takes a while, and the customer may have gone on working on the shirt */
async function tell(work: Promise<boolean>): Promise<void> {
  const found = await work
  const { phase, message } = useAiPictures.getState()
  if (phase === "idle" || useEditorUi.getState().panel === "ai") return
  toast(found ? "Ảnh vẽ xong rồi" : (message ?? "Chưa tạo được ảnh"), {
    id: "ai-pictures",
    duration: 15_000,
    action: { label: "Xem", onClick: () => useEditorUi.getState().panel !== "ai" && useEditorUi.getState().togglePanel("ai") },
  })
}

const start = () => void tell(drawPictures(useDesignStore.getState().garment?.color.is_dark ? "dark" : "light"))
const look = () => void tell(findPictures())

export function useAiDrawing() {
  const state = useAiPictures()
  // The panel opens on the pictures of before a reload
  useEffect(() => {
    if (useAiPictures.getState().phase === "idle") look()
  }, [])
  return { ...state, start, look, write: (prompt: string) => useAiPictures.setState({ prompt }) }
}
