"use client"

import { useCallback, useState } from "react"
import Link from "next/link"
import type { GarmentColor } from "@tshirt-platform/shared"
import { formatVND } from "@/lib/format"
import type { CardProduct } from "@/lib/product/catalog"
import { sidesText, sizesText } from "@/lib/product/card-words"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { GarmentPicture } from "./GarmentPicture"
import { ShopPhoto } from "./ShopPhoto"

interface Props {
  product: CardProduct
  /** The colour to show it in, if it comes in that. `wanted` when the customer asked for it: then it beats the shop's photo */
  color?: string
  wanted?: boolean
  heading?: "h2" | "h3"
}

const SHOWN_COLORS = 6
/** A product whose colours the shop has not described yet */
const PLAIN: GarmentColor = { name: "", hex: "#f4f4f0", is_dark: false, needs_underbase: false }

/** A product in the shop window. Its swatches dye it before it is opened */
export function ProductCard({ product, color: start, wanted = false, heading: Heading = "h2" }: Props) {
  const { id, title, price, priceVaries, colors, garment, photo, sizes, sides, soldOut } = product
  const [picked, setPicked] = useState<GarmentColor | null>(null)
  const [broken, setBroken] = useState(false)
  const onBroken = useCallback(() => setBroken(true), [])
  const asked = colors.find((c) => c.name.toLowerCase() === start?.toLowerCase())
  const color = picked ?? asked ?? colors[0] ?? PLAIN
  const shownPhoto = photo && !broken && !picked && !(wanted && asked) ? photo : null
  const chosen = !shownPhoto && color.name !== ""
  const href = chosen ? `/products/${id}?${new URLSearchParams({ color: color.name })}` : `/products/${id}`
  const rest = colors.length - SHOWN_COLORS

  return (
    <li className="inked flex min-w-0 flex-col bg-white">
      <Link href={href} className="group flex flex-1 flex-col outline-offset-4">
        <div className="relative grid aspect-square place-items-center overflow-clip border-b-[2.5px] border-ink bg-stage *:transition-[scale] *:duration-300 group-hover:*:scale-104">
          {shownPhoto ? (
            <ShopPhoto src={shownPhoto} alt="" lazy onBroken={onBroken} className="size-full object-cover" />
          ) : (
            <GarmentPicture garment={garment} hex={color.hex} />
          )}
        </div>
        <div className="flex flex-1 flex-col px-3 pt-3 lg:px-4">
          <Heading className="display line-clamp-3 text-2xl wrap-anywhere sm:text-3xl lg:text-4xl" title={title.length > 40 ? title : undefined}>{title}</Heading>
          <p className="mt-1 text-lg font-semibold whitespace-nowrap tabular-nums">
            {priceVaries && <span className="font-normal">{t("price.from")} </span>}
            {formatVND(price)}
          </p>
          <p className="mt-1 text-sm text-ink-2">{[sizesText(sizes), sidesText(sides)].filter(Boolean).map((words) => words.replaceAll(" ", "\u00a0")).join(" · ")}</p>
          {soldOut && <p className="mt-2 w-fit bg-ink px-2 py-0.5 text-sm font-semibold text-white">{t("card.soldOut")}</p>}
        </div>
      </Link>
      <div role="group" aria-label={t("card.colors", { product: title })} className="mt-auto flex min-h-11 flex-wrap items-center px-1.5 pt-1.5 pb-2.5 lg:px-2.5">
        {colors.slice(0, SHOWN_COLORS).map((c) => {
          const active = chosen && c.name === color.name
          return (
            <button key={c.name} type="button" aria-label={c.name} title={c.name} aria-pressed={active} onClick={() => setPicked(c)} className="size-8 p-1 sm:size-9 sm:p-1.5">
              <span className={cn("block size-full rounded-full border-2 border-ink", active && "shadow-[inset_0_0_0_3px_#fff]")} style={{ backgroundColor: c.hex }} />
            </button>
          )
        })}
        {rest > 0 && (
          <Link href={href} aria-label={t("card.moreColors", { product: title, count: rest })} className="grid h-8 min-w-8 place-items-center px-1 text-sm font-semibold underline-offset-4 hover:underline sm:h-9">
            +{rest}
          </Link>
        )}
      </div>
    </li>
  )
}
