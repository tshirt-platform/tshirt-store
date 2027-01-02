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

const release = ({ images }: NamePicture): void => images.forEach(({ url }) => URL.revokeObjectURL(url))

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
      const opening = (fillers.current ??= Promise.all(
        sides.filter((s) => fieldsIn(s.json).length > 0).map(async (side) => ({ side, filler: await openFiller(side.json, side.layout) }))))
      // One that failed is not kept: the next change tries again
      opening.catch(() => {
        if (fillers.current === opening) fillers.current = null
      })
      const picture: NamePicture = { images: [], tooWide: [] }
      for (const { side, filler } of await opening) {
        if (!wantedStill) return release(picture)
        picture.tooWide.push(...filler.fill(words))
        const art = await exportArtworkPng(filler.canvas, side.layout, 1)
        const shown = await renderFlatPreview(side.layout, garment.color, art)
        if (!wantedStill) return release(picture)
        picture.images.push({ side: side.side, url: URL.createObjectURL(shown) })
      }
      made.current.set(pictureKey(words, garment), picture)
      setPictures(new Map(made.current))
    }
    const timer = setTimeout(async () => {
      const all = JSON.parse(wishes) as Words[]
      const keys = new Set(all.map((words) => pictureKey(words, garment)))
      // What was there while someone typed is not asked for again
      for (const [key, picture] of made.current) {
        if (keys.has(key)) continue
        release(picture)
        made.current.delete(key)
      }
      setPictures(new Map(made.current))
      for (const words of all) {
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
      for (const picture of all.values()) release(picture)
      all.clear()
    }
  }, [])

  return pictures
}
