"use client"

import { useEffect, useState } from "react"
import type { GarmentColor } from "@tshirt-platform/shared"
import { renderFlatPreview } from "@/lib/design/flat-preview"
import { requestPreview } from "@/lib/design/preview"
import type { PreviewView } from "@/lib/design/preview-views"
import { InternalError } from "@/lib/internal-error"
import { layoutForGarment } from "@/lib/print/garment"
import { useDesignStore } from "@/lib/store/design.store"
import type { Preview } from "./usePreview"

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new InternalError("Canvas export failed"))), "image/png")
  })

/** A finished picture of one view, without WebGL: from the render service, else the flat drawing */
export async function finishedPicture(preview: Preview, view: PreviewView, color: GarmentColor, width: number): Promise<Blob> {
  const { garment } = useDesignStore.getState()
  if (view.kind === "turn" || !garment) throw new InternalError("This view has no still picture")
  if (view.kind === "photo") {
    const artwork = await toPng(preview.artwork[view.side].canvas)
    const photo = await requestPreview({ artwork, mockupId: view.mockup.id, garmentHex: color.hex, width })
    if (photo) return photo
  }
  const design = preview.sides.find((s) => s.side === view.side)
  return renderFlatPreview(layoutForGarment(garment, view.side), color, design?.png ?? null)
}

/** The same as an address for <img>; null while it is being made */
export function useServerPicture(preview: Preview, view: PreviewView, color: GarmentColor, width: number): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    let made: string | null = null
    finishedPicture(preview, view, color, width)
      .then((blob) => {
        if (!live) return
        made = URL.createObjectURL(blob)
        setUrl(made)
      })
      .catch(() => live && setUrl(null))
    return () => {
      live = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [preview, view, color, width])
  return url
}
