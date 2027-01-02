"use client"

import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { memberOf, wearerText } from "@/lib/cart/groups"
import { lineSubtotal, previewOf, readDesign, type CartLine } from "@/lib/cart/line-item"
import { formatVND } from "@/lib/format"
import { sizeText } from "@/lib/print/garment-words"
import { t } from "@/lib/texts"
import { LineQuantity } from "./LineQuantity"
import { usePercentLost } from "./RemoveGroup"

interface Props {
  line: CartLine
  /** False leaves its place empty: the picture is that of the line above */
  picture: boolean
  busy: boolean
  onZoom: () => void
  onQuantity: (quantity: number) => void
  /** `ask`: a discount goes with it */
  onRemove: (ask: boolean) => void
}

/** One piece of a group: whose it is, or its size */
export function GroupRow({ line, picture, busy, onZoom, onQuantity, onRemove }: Props) {
  const design = readDesign(line)
  const loses = usePercentLost(line.quantity) !== null
  const member = memberOf(line)
  const who = member && wearerText(member)
  const cloth = design?.garment ? [who && line.title, design.garment.color_name, sizeText(design.garment.size)].filter(Boolean).join(" · ") : line.title
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span className="w-14 shrink-0">
        {picture && design && (
          <button type="button" onClick={onZoom} aria-label={t("cart.line.view")} className="block aspect-[4/5] w-14 overflow-hidden bg-stage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewOf(design.designs[0])} alt="" loading="lazy" className="size-full object-cover" />
          </button>
        )}
      </span>
      <div className="min-w-0 flex-1 basis-32 text-sm">
        {who && <p className="font-semibold wrap-anywhere">{who}</p>}
        <p className={who ? "text-muted-foreground" : "font-semibold"}>{cloth}</p>
        <p className="text-muted-foreground tabular-nums">{formatVND(lineSubtotal(line))}</p>
      </div>
      <div className="ml-auto flex items-center">
        <LineQuantity line={line} busy={busy} onQuantity={onQuantity} />
        <Button variant="ghost" size="icon" className="size-11" onClick={() => onRemove(loses)} disabled={busy} aria-label={t("cart.line.remove")}>
          <X className="size-4" />
        </Button>
      </div>
    </li>
  )
}
