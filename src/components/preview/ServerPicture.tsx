"use client"

import type { GarmentColor } from "@tshirt-platform/shared"
import type { Preview } from "@/hooks/usePreview"
import { useServerPicture } from "@/hooks/useServerPicture"
import type { PreviewView } from "@/lib/design/preview-views"
import { t } from "@/lib/texts"

interface Props {
  preview: Preview
  view: PreviewView
  color: GarmentColor
  width: number
  alt: string
}

/** A still picture for products without photos and browsers without WebGL */
export function ServerPicture({ preview, view, color, width, alt }: Props) {
  const url = useServerPicture(preview, view, color, width)
  if (!url) {
    return <span role="status" className="grid size-full place-items-center bg-stage">{alt && t("preview.pictureLoading")}</span>
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} className={view.kind === "flat" ? "size-full bg-stage object-contain" : "size-full object-cover"} />
}
