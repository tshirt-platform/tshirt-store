"use client"

import { useState } from "react"
import Link from "next/link"
import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatVND } from "@/lib/format"
import { sizeText } from "@/lib/print/garment-words"
import { t } from "@/lib/texts"
import {
  editDesignHref,
  lineSubtotal,
  previewOf,
  readDesign,
  sideLabel,
  type CartLine,
} from "@/lib/cart/line-item"
import { DesignLightbox } from "./DesignLightbox"
import { LineQuantity } from "./LineQuantity"
import { LostSides } from "./LostSides"

interface Props {
  line: CartLine
  busy: boolean
  onQuantity: (quantity: number) => void
  onRemove: () => void
}

export function CartItem({ line, busy, onQuantity, onRemove }: Props) {
  const [zoom, setZoom] = useState(false)
  const design = readDesign(line)
  const image = design ? previewOf(design.designs[0]) : (line.thumbnail ?? null)
  const editHref = design ? editDesignHref(line) : null

  return (
    <li className="flex gap-4 inked bg-white p-4" aria-busy={busy}>
      <button
        type="button"
        disabled={!design}
        onClick={() => setZoom(true)}
        aria-label={t("cart.line.view")}
        className="aspect-[4/5] w-24 shrink-0 self-start overflow-hidden bg-stage sm:w-36"
      >
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={line.title} className="size-full object-cover" />
        )}
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="display text-3xl">{line.title}</h3>
            {design?.garment && (
              <p className="text-muted-foreground text-sm">
                {design.garment.color_name} · {sizeText(design.garment.size)}
              </p>
            )}
            {design && (
              <p className="text-muted-foreground text-sm">
                {t("cart.line.print", { sides: design.designs.map((d) => sideLabel(d.side)).join(", ") })}
              </p>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={onRemove} disabled={busy} aria-label={t("cart.line.remove")}>
            <Trash2 className="size-4" />
          </Button>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <LineQuantity line={line} busy={busy} onQuantity={onQuantity} />

          <div className="text-right">
            <div className="text-muted-foreground text-sm">
              {formatVND(line.unit_price)} × {line.quantity}
            </div>
            <div className="font-semibold">{formatVND(lineSubtotal(line))}</div>
          </div>
        </div>

        <LostSides line={line} />

        {editHref && (
          <Link href={editHref} className="text-muted-foreground hover:text-foreground mt-1 inline-flex h-11 items-center gap-2 self-start font-semibold underline underline-offset-4 hover:underline">
            <Pencil className="size-4" aria-hidden /> {t("cart.line.edit")}
          </Link>
        )}
      </div>

      {design && <DesignLightbox
          title={line.title}
          images={design.designs.map((d) => ({ side: d.side, url: previewOf(d) }))}
          open={zoom}
          onOpenChange={setZoom}
        />}
    </li>
  )
}
