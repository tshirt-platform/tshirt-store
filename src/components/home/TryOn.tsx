"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { DEFAULT_GARMENT_COLORS, findGarmentColor, type GarmentColor } from "@tshirt-platform/shared"
import { useWordsArtwork } from "@/hooks/useWordsArtwork"
import { designSettings } from "@/lib/site/design"
import { useHomeShirt } from "@/lib/store/home-shirt.store"
import { t } from "@/lib/texts"
import type { HeroProduct } from "./TemplatesOn"

interface TryOnState {
  shirt: HeroProduct | null
  colors: GarmentColor[]
  color: GarmentColor
  /** The sentence on the shirt, drawn; null until its font is there */
  artwork: HTMLCanvasElement | null
  /** Carries on with this shirt in the editor */
  href: string
  pick: (color: GarmentColor) => void
  print: (words: string) => void
}

const TryOnContext = createContext<TryOnState | null>(null)

export function useTryOn(): TryOnState {
  const state = useContext(TryOnContext)
  if (!state) throw new Error("useTryOn needs a TryOn around it")
  return state
}

/** The first few colours, with the one the shop starts with always among them */
function shownColors(all: GarmentColor[]): GarmentColor[] {
  const shown = all.slice(0, designSettings().homeColors)
  const first = findGarmentColor(t("start.color"), all)
  return !first || shown.includes(first) ? shown : [...shown.slice(0, -1), first]
}

interface Props {
  coming: Promise<HeroProduct | null>
  /** What the shirt says before the visitor has typed anything */
  words: string
  children: ReactNode
}

/** The visitor's sentence on a shirt, for every part of the home page that shows it, in whatever order they stand */
export function TryOn({ coming, words, children }: Props) {
  // The words can be typed before the shop has answered, and must not be lost when it does
  const [shirt, setShirt] = useState<HeroProduct | null>(null)
  useEffect(() => {
    let left = false
    void coming.then((found) => left || setShirt(found))
    return () => {
      left = true
    }
  }, [coming])
  const colors = shownColors(shirt?.colors.length ? shirt.colors : DEFAULT_GARMENT_COLORS)
  const [picked, setPicked] = useState(() => t("start.color"))
  const color: GarmentColor = findGarmentColor(picked, colors) ?? colors[0]
  const [printed, setPrinted] = useState(words)
  const artwork = useWordsArtwork(printed, color, shirt?.garment)
  useEffect(() => {
    if (artwork) useHomeShirt.getState().wear(color, artwork)
  }, [artwork, color])
  const query = new URLSearchParams({ color: color.name, ...(printed ? { text: printed } : {}) })
  const href = shirt ? `/design/${shirt.id}?${query}` : "/products"

  const state = useMemo<TryOnState>(
    () => ({ shirt, colors, color, artwork, href, pick: (c) => setPicked(c.name), print: setPrinted }),
    // `colors` is cut anew on every render and only changes with the shirt
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shirt, color, artwork, href]
  )
  return <TryOnContext value={state}>{children}</TryOnContext>
}
