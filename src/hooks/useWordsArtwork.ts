"use client"

import { useEffect, useState } from "react"
import { DEFAULT_PRINT_CONFIG_META, derivePrintArea, toGarmentMeasurements, type GarmentColor, type GarmentMeasurements } from "@tshirt-platform/shared"
import { drawWords } from "@/lib/design/words"
import { placeArtwork } from "@/lib/mockup/artwork"
import { inkOn } from "@/lib/print/contrast"
import { buildEditorLayout } from "@/lib/print/editor-layout"
import { getGarmentArt } from "@/lib/print/garment-art"

function chestOf(garment: GarmentMeasurements) {
  const layout = (g: GarmentMeasurements) => buildEditorLayout(derivePrintArea(g, "front"), getGarmentArt("front"))
  try {
    return layout(garment)
  } catch {
    return layout(DEFAULTS) // settings that cannot be printed must not take the home page down
  }
}

const DEFAULTS = toGarmentMeasurements(DEFAULT_PRINT_CONFIG_META)

/** The words as a print on this product, in the ink that reads on this fabric. Null until the font is there */
export function useWordsArtwork(words: string, color: GarmentColor, garment: GarmentMeasurements = DEFAULTS): HTMLCanvasElement | null {
  const [artwork, setArtwork] = useState<HTMLCanvasElement | null>(null)
  const ink = inkOn(color).hex
  useEffect(() => {
    const layout = chestOf(garment)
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
  }, [words, ink, garment])
  return artwork
}
