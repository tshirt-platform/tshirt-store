"use client"

import { useEffect } from "react"
import { drawPictures, findPictures } from "@/lib/ai-pictures/draw"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { useDesignStore } from "@/lib/store/design.store"
import { tell } from "./ai-notice"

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
