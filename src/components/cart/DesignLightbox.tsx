"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { sideLabel } from "@/lib/cart/line-item"

export interface LightboxImage {
  side: "front" | "back"
  url: string
}

interface Props {
  title: string
  images: LightboxImage[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Full-size preview of each printed side of an item, in the cart or on an order */
export function DesignLightbox({ title, images, open, onOpenChange }: Props) {
  const [index, setIndex] = useState(0)
  const image = images[Math.min(index, images.length - 1)]
  if (!image) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {images.length > 1 && (
          <div className="flex gap-1">
            {images.map((d, i) => (
              <button
                key={d.side}
                type="button"
                onClick={() => setIndex(i)}
                className={cn(
                  "border border-line px-3 py-1 text-sm",
                  i === index ? "bg-ink text-white" : "hover:bg-black/5"
                )}
              >
                {sideLabel(d.side)}
              </button>
            ))}
          </div>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.url}
          alt={`${title} - ${sideLabel(image.side)}`}
          className="max-h-[70vh] w-full bg-stage object-contain"
        />
      </DialogContent>
    </Dialog>
  )
}
