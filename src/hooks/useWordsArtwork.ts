"use client"

import { useEffect, useState } from "react"
import { DEFAULT_PRINT_CONFIG_META, derivePrintArea, toGarmentMeasurements, type GarmentColor, type GarmentMeasurements } from "@tshirt-platform/shared"
import { drawWords, type WordsFont } from "@/lib/design/words"
import { placeArtwork } from "@/lib/mockup/artwork"
import { inkOn } from "@/lib/print/contrast"
import { DEFAULT_DESIGN } from "@/lib/site/design-defaults"
import { designSettings } from "@/lib/site/design"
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

/** The font the editor will open these words in, loaded */
async function fontFor(words: string): Promise<WordsFont> {
  // The usual one is on the page already, for its headings
  if (designSettings().defaultFont === DEFAULT_DESIGN.defaultFont) {
    const usual = { family: getComputedStyle(document.documentElement).getPropertyValue("--font-display"), weight: 850, lineHeight: 1.05 }
    await document.fonts.load(`${usual.weight} 100px ${usual.family}`, words.toUpperCase()).catch(() => {})
    return usual
  }
  const { defaultFont, loadDesignFont } = await import("@/lib/canvas/fonts")
  const { family, weight } = defaultFont()
  await loadDesignFont(family, weight)
  return { family: `"${family}"`, weight, lineHeight: 1.3 }
}

/** The words as a print on this product, in the ink that reads on this fabric. Null until the font is there */
export function useWordsArtwork(words: string, color: GarmentColor, garment: GarmentMeasurements = DEFAULTS): HTMLCanvasElement | null {
  const [artwork, setArtwork] = useState<HTMLCanvasElement | null>(null)
  const ink = inkOn(color).hex
  useEffect(() => {
    const layout = chestOf(garment)
    let live = true
    void (async () => {
      const { canvas } = await placeArtwork(drawWords(words, ink, await fontFor(words), layout), layout)
      if (live) setArtwork(canvas)
    })()
    return () => {
      live = false
    }
  }, [words, ink, garment])
  return artwork
}
