"use client"

import { useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import type { GarmentColor } from "@tshirt-platform/shared"
import { sizeProblem, sizesOf, withColor, withSize, type GarmentContext } from "@/lib/print/garment"
import { madeColorNamed, recolored } from "@/lib/product/choice"
import { normalize } from "@/lib/product/variants"
import { t } from "@/lib/texts"

function remember(garment: GarmentContext): void {
  const url = new URL(window.location.href)
  url.searchParams.set("color", garment.color.name)
  if (garment.size) url.searchParams.set("size", garment.size)
  else url.searchParams.delete("size")
  window.history.replaceState(null, "", url)
}

/** Colour and size live in the address, so a reload, a shared link and Back from the editor all keep them */
export function useProductChoice(start: GarmentContext) {
  const params = useSearchParams()
  const [note, setNote] = useState<string | null>(null)
  const askedColor = params.get("color")
  const askedSize = params.get("size")

  const garment = useMemo(() => {
    const colored = withColor(start, madeColorNamed(start, askedColor) ?? start.color)
    const size = askedSize && sizesOf(colored).find((s) => normalize(s) === normalize(askedSize))
    return size && sizeProblem(colored, size) === null ? withSize(colored, size) : colored
  }, [start, askedColor, askedSize])

  // From an old link, or one written by hand
  const missing = askedColor && !madeColorNamed(start, askedColor) ? t("buy.color.missing", { color: askedColor.slice(0, 40) }) : null

  return {
    garment,
    /** What happened to the size when the colour changed, or why the colour asked for is not on show */
    note: note ?? missing,
    colorAsked: askedColor !== null && missing === null,
    pickColor: (color: GarmentColor) => {
      const next = recolored(garment, color)
      setNote(next.note)
      remember(next.garment)
    },
    pickSize: (size: string) => {
      setNote(null)
      remember(withSize(garment, size))
    },
  }
}
