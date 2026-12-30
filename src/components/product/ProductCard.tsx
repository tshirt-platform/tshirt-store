"use client"

import { useState } from "react"
import Link from "next/link"
import { formatVND } from "@/lib/format"
import type { CatalogItem } from "@/lib/product/catalog"
import { GarmentPicture } from "./GarmentPicture"

/** A product in the shop window. Its swatches dye the shirt before it is opened */
export function ProductCard({ product, startColor }: { product: CatalogItem; startColor: string }) {
  const { id, title, price, colors, shirtType, photo, description } = product
  const [color, setColor] = useState(() => colors.find((c) => c.name === startColor) ?? colors[0])
  if (!color) return null
  return (
    <li className="inked flex flex-col bg-white">
      <Link href={`/products/${id}?${new URLSearchParams({ color: color.name })}`} className="group flex flex-1 flex-col">
        <div className="grid aspect-square place-items-center overflow-clip border-b-[2.5px] border-ink bg-stage *:transition-[scale] *:duration-300 group-hover:*:scale-104">
          <GarmentPicture title={title} shirtType={shirtType} photo={photo} color={color} />
        </div>
        <div className="flex items-baseline justify-between gap-3 px-4 pt-4">
          <h2 className="display text-4xl">{title}</h2>
          <p className="font-semibold whitespace-nowrap tabular-nums">{formatVND(price)}</p>
        </div>
        {description && <p className="px-4 pt-1 text-[15px] text-ink-2">{description}</p>}
      </Link>
      <div role="group" aria-label={`Màu ${title}`} className="flex flex-wrap px-2.5 pb-3 pt-2">
        {colors.map((c) => (
          <button key={c.name} type="button" aria-label={c.name} title={c.name} aria-pressed={c.name === color.name} onClick={() => setColor(c)} className="group/dot size-9 p-1.5">
            <span className="block size-full rounded-full border-2 border-ink group-aria-pressed/dot:shadow-[inset_0_0_0_3px_#fff]" style={{ backgroundColor: c.hex }} />
          </button>
        ))}
      </div>
    </li>
  )
}
