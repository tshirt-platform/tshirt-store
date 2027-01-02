"use client"

import { useEffect, useRef, useState } from "react"
import type { DesignSide } from "@tshirt-platform/shared"
import { exportArtworkPng } from "@/lib/design/export"
import { renderFlatPreview } from "@/lib/design/flat-preview"
import type { SideExport } from "@/lib/design/save"
import { fieldsIn } from "@/lib/names/fields"
import { openFiller, type Filler } from "@/lib/names/fill"
import type { Field, Words } from "@/lib/names/types"
import type { GarmentContext } from "@/lib/print/garment"

export interface NamePicture {
  images: { side: DesignSide; url: string }[]
  /** What does not fit even when it is set smaller */
  tooWide: Field[]
}

/** While someone types, the pictures wait for a pause */
const PAUSE_MS = 350

export const pictureKey = (words: Words, garment: GarmentContext): string => JSON.stringify([words.name, words.number, garment.color.name])

/** The garment of everyone on the list, as it will be printed. They come in one by one */
export function useNamePictures(sides: SideExport[], garment: GarmentContext, wanted: Words[]): Map<string, NamePicture> {
  const [pictures, setPictures] = useState<Map<string, NamePicture>>(new Map())
  const made = useRef(new Map<string, NamePicture>())
  const fillers = useRef<Promise<{ side: SideExport; filler: Filler }[]> | null>(null)
  const wishes = JSON.stringify(wanted)

  useEffect(() => {
    let wantedStill = true
    const draw = async (words: Words) => {
      fillers.current ??= Promise.all(
        sides.filter((s) => fieldsIn(s.json).length > 0).map(async (side) => ({ side, filler: await openFiller(side.json, side.layout) })))
      const picture: NamePicture = { images: [], tooWide: [] }
      for (const { side, filler } of await fillers.current) {
        if (!wantedStill) return
        picture.tooWide.push(...filler.fill(words))
        const art = await exportArtworkPng(filler.canvas, side.layout, 1)
        picture.images.push({ side: side.side, url: URL.createObjectURL(await renderFlatPreview(side.layout, garment.color, art)) })
      }
      made.current.set(pictureKey(words, garment), picture)
      setPictures(new Map(made.current))
    }
    const timer = setTimeout(async () => {
      for (const words of JSON.parse(wishes) as Words[]) {
        if (!wantedStill) return
        // A font or a picture that did not arrive: ordering tries again, and says so
        if (!made.current.has(pictureKey(words, garment))) await draw(words).catch(() => undefined)
      }
    }, PAUSE_MS)
    return () => {
      wantedStill = false
      clearTimeout(timer)
    }
  }, [sides, garment, wishes])

  useEffect(() => {
    const all = made.current
    return () => {
      void fillers.current?.then((open) => open.forEach(({ filler }) => filler.dispose()), () => undefined)
      fillers.current = null
      for (const { images } of all.values()) images.forEach(({ url }) => URL.revokeObjectURL(url))
      all.clear()
    }
  }, [])

  return pictures
}
