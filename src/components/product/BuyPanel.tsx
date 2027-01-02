"use client"

import Link from "next/link"
import { ArrowRight, ListOrdered, Users } from "lucide-react"
import type { GarmentColor } from "@tshirt-platform/shared"
import { ColorChoices } from "@/components/preview/ColorChoices"
import { ClosedNote } from "@/components/site/ClosedShop"
import { TierList } from "@/components/discounts/TierList"
import type { QuantityTier } from "@/lib/discounts/tiers"
import { formatVND } from "@/lib/format"
import { SIDE_LABEL } from "@/lib/design/preview-views"
import { colorProblem, sidesOf, sizeProblem, sizesOf, type GarmentContext } from "@/lib/print/garment"
import { isShirt, nounOf, sizeText } from "@/lib/print/garment-words"
import { closedReason, colorsUnknown, madeColors, priceOf } from "@/lib/product/choice"
import { canJoin } from "@/lib/family/place"
import { designHref, familyHref, namesHref } from "@/lib/product/hrefs"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { printSizeText } from "./PrintFrame"

/** The one thing this page is for */
export function DesignButton({ garment, className }: { garment: GarmentContext; className?: string }) {
  const look = cn("flex h-16 items-center justify-center gap-3 px-6 text-xl font-semibold whitespace-nowrap text-white", className)
  if (garment.printBroken) return <p className={cn(look, "bg-ink-2")}>{t("buy.noDesign")}</p>
  return (
    <Link
      href={designHref(garment)}
      className={cn(look, "bg-ink shadow-[7px_7px_0_var(--pink)] transition-[translate,box-shadow] duration-100 hover:bg-black active:translate-[4px] active:shadow-[3px_3px_0_var(--pink)]")}
    >
      {t("buy.design")} <ArrowRight className="size-6" aria-hidden />
    </Link>
  )
}

export function Price({ garment, className }: { garment: GarmentContext; className?: string }) {
  const price = priceOf(garment)
  if (!price) return <span className={className}>{t("price.none")}</span>
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)}>
      {price.from && <span className="font-normal">{t("price.from")} </span>}
      {formatVND(price.amount)}
    </span>
  )
}

/** What is asked most before starting, with the way to the rest of it further down */
function InShort({ garment }: { garment: GarmentContext }) {
  const sides = sidesOf(garment).map((side) => ({ name: SIDE_LABEL[side].toLowerCase(), size: printSizeText(garment, side).replaceAll(" ", "\u00a0") }))
  const alike = sides.length > 1 && sides.every((s) => s.size === sides[0].size)
  const printed = alike ? t("product.fact.print.bothSides", { size: sides[0].size }) : sides.map((s) => t("product.fact.print.side", { side: s.name, size: s.size })).join(", ")
  const facts = [
    ...(garment.usesDefaultConfig ? [] : [["#cach-in", t("product.print"), printed]]),
    ["#giao-hang", t("product.pay"), t("product.fact.pay")],
  ]
  return (
    <ul className="mt-8 border-t-[2.5px] border-ink">
      {facts.map(([href, name, text]) => (
        <li key={href} className="border-b border-line last:border-b-0">
          <a href={href} className="flex min-h-12 items-center gap-4 py-2.5 hover:underline hover:underline-offset-4">
            <span className="w-20 shrink-0 font-semibold">{name}</span>
            {text}
          </a>
        </li>
      ))}
    </ul>
  )
}

interface Props {
  garment: GarmentContext
  title: string
  description: string | null
  note: string | null
  tiers: QuantityTier[]
  onColor: (color: GarmentColor) => void
  onSize: (size: string) => void
}

/** A long name in the largest letters would push everything else off the screen */
const titleSize = (title: string) => (title.length > 45 ? "text-4xl lg:text-5xl" : title.length > 22 ? "text-5xl lg:text-6xl" : "text-6xl lg:text-7xl")

/** Name, price, colour and size, and the way into the editor */
export function BuyPanel({ garment, title, description, note, tiers, onColor, onSize }: Props) {
  const noun = nounOf(garment.shirtType)
  const colors = madeColors(garment)
  const sizes = sizesOf(garment)
  const closed = closedReason(garment)
  const family = canJoin(garment)
  const anySize = { ...garment, size: null, variantId: null }
  const soldOut = colors.flatMap((c) => colorProblem(anySize, c) ?? [])

  return (
    <div className="px-4 pt-6 pb-8 lg:px-12 lg:pt-8 lg:pb-14">
      <h1 className={cn("display wrap-anywhere", titleSize(title))}>{title}</h1>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-2.5">
        <Price garment={garment} className="text-3xl font-semibold" />
        {garment.variants.some((v) => v.price !== null) && <span className="text-ink-2">{t("product.priceNote")}</span>}
      </p>
      <TierList tiers={tiers} piece={isShirt(garment.shirtType) ? noun : t("noun.product")} className="mt-5" />
      {description && <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed whitespace-pre-line">{description}</p>}
      {closed && <p role="note" className="mt-5 bg-sun px-4 py-3 font-semibold">{closed}</p>}
      {!closed && <ClosedNote className="mt-5" />}

      {colors.length > 0 && (
        <>
          <h2 className="mt-7 mb-1.5 font-semibold">
            {t("buy.color", { noun })} <span className="ml-1.5 font-normal text-ink-2">{garment.color.name}</span>
          </h2>
          <ColorChoices noun={noun} colors={colors} selected={garment.color} unavailable={(c) => colorProblem(anySize, c)} onPick={onColor} className="-ml-1.5" />
          {/* The reason on the swatch shows only to a mouse or a keyboard */}
          {!closed && soldOut.length > 0 && <p className="mt-1.5 text-[15px] text-ink-2">{soldOut.join(". ")}.</p>}
        </>
      )}

      <h2 className="mt-6 mb-2.5 flex items-baseline justify-between gap-3 font-semibold">
        <span>
          {t("buy.size")} <span className="ml-1.5 font-normal text-ink-2">{garment.size ? (sizes.length > 1 ? garment.size : "") : t("buy.size.later")}</span>
        </span>
        <a href="#so-do" className="font-normal underline underline-offset-4">{t("buy.size.guide")}</a>
      </h2>
      <div role="group" aria-label={t("buy.size.group", { noun })} className={cn("grid gap-2", sizes.length > 1 ? "grid-cols-[repeat(auto-fill,minmax(3.9rem,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))]" : "w-fit")}>
        {sizes.map((size) => {
          const problem = colorsUnknown(garment) ? t("unavailable.noColors") : sizeProblem(garment, size)
          return (
            <button
              key={size}
              type="button"
              aria-label={problem ? t("buy.size.problem", { size: sizeText(size), reason: problem }) : sizeText(size)}
              aria-pressed={size === garment.size}
              disabled={problem !== null}
              onClick={() => onSize(size)}
              className="inked flex min-h-14 flex-col items-center justify-center bg-white px-1 py-1.5 text-lg leading-tight font-semibold transition-colors hover:bg-sun disabled:border-line disabled:bg-transparent disabled:text-ink-2 disabled:hover:bg-transparent aria-pressed:bg-ink aria-pressed:text-white"
            >
              <span className={cn("px-1 wrap-anywhere", problem && "line-through")}>{size}</span>
              {problem && <span className="text-xs font-normal whitespace-nowrap">{problem}</span>}
            </button>
          )
        })}
      </div>
      <p role="status" className="mt-2 text-[15px] font-semibold empty:hidden">{note}</p>

      {/* On a phone the same button stays at the bottom of the screen */}
      <DesignButton garment={garment} className="mt-7 mr-[7px] max-lg:hidden" />
      {family && (
        <Link href={familyHref(garment)} className="mt-4 flex w-fit min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
          <Users className="size-5 shrink-0" aria-hidden /> {t("family.enter")}
        </Link>
      )}
      {!garment.printBroken && !closed && (
        <Link href={namesHref(garment)} className="mt-1 flex min-h-11 w-fit items-center gap-2 font-semibold underline underline-offset-4">
          <ListOrdered className="size-5 shrink-0" aria-hidden /> {t("names.enter")}
        </Link>
      )}
      {!garment.printBroken && <InShort garment={garment} />}
    </div>
  )
}
