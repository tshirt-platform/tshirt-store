"use client"

import { useEffect, useState } from "react"
import { DEFAULT_PRINT_CONFIG_META, derivePrintArea, toGarmentMeasurements, type GarmentColor } from "@tshirt-platform/shared"
import { drawWords } from "@/lib/design/words"
import { placeArtwork } from "@/lib/mockup/artwork"
import { inkOn } from "@/lib/print/contrast"
import { buildEditorLayout } from "@/lib/print/editor-layout"
import { getGarmentArt } from "@/lib/print/garment-art"

const layout = buildEditorLayout(derivePrintArea(toGarmentMeasurements(DEFAULT_PRINT_CONFIG_META), "front"), getGarmentArt("front"))

/** The words as a print, in the ink that reads on this fabric. Null until the font is there */
export function useWordsArtwork(words: string, color: GarmentColor): HTMLCanvasElement | null {
  const [artwork, setArtwork] = useState<HTMLCanvasElement | null>(null)
  const ink = inkOn(color).hex
  useEffect(() => {
    let live = true
    void (async () => {
      const family = getComputedStyle(document.documentElement).getPropertyValue("--font-display")
      await document.fonts.load(`850 100px ${family}`, words.toUpperCase()).catch(() => {})
      const { canvas } = await placeArtwork(drawWords(words, ink, family, layout), layout)
      if (live) setArtwork(canvas)
    })()
    return () => {
      live = false
    }
  }, [words, ink])
  return artwork
}
