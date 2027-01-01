"use client"

import type { ReactNode } from "react"
import { useProductChoice } from "@/hooks/useProductChoice"
import type { QuantityTier } from "@/lib/discounts/tiers"
import { sizesOf, type GarmentContext } from "@/lib/print/garment"
import { sizeText } from "@/lib/print/garment-words"
import { closedReason, madeColors } from "@/lib/product/choice"
import { BuyPanel, DesignButton, Price } from "./BuyPanel"
import { ProductStage, useStage } from "./ProductStage"
import { SizeGuide } from "./SizeGuide"

interface Props {
  start: GarmentContext
  title: string
  description: string | null
  photos: string[]
  /** The shop's discounts by quantity */
  tiers: QuantityTier[]
  /** What does not depend on the choice: the cloth, the print, delivery, other products */
  children: ReactNode
}

/** A product's page. Its picture, price and size table follow the colour and size being chosen */
export function ProductView({ start, title, description, photos, tiers, children }: Props) {
  const { garment, note, colorAsked, pickColor, pickSize } = useProductChoice(start)
  const stage = useStage(photos, colorAsked)
  const chosen = closedReason(garment) ? null : [madeColors(garment).length > 0 ? garment.color.name : null, garment.size && sizesOf(garment).length > 1 ? sizeText(garment.size) : null].filter(Boolean).join(", ")

  return (
    <div>
      <div className="border-ink lg:grid lg:grid-cols-[1.35fr_1fr] lg:border-b-[2.5px]">
        <ProductStage garment={garment} title={title} photos={stage.photos} view={stage.view} onView={stage.setView} onBroken={stage.onBroken} />
        <BuyPanel
          garment={garment}
          title={title}
          description={description}
          note={note}
          tiers={tiers}
          onColor={(c) => {
            pickColor(c)
            stage.showColor()
          }}
          onSize={pickSize}
        />
      </div>
      <SizeGuide garment={garment} />
      {children}
      <div className="sticky bottom-0 z-30 flex items-center gap-4 border-t-[2.5px] border-ink bg-white px-4 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <p className="min-w-0 flex-1 leading-tight">
          <Price garment={garment} className="block text-lg font-semibold" />
          {chosen && <span className="block truncate text-sm text-ink-2">{chosen}</span>}
        </p>
        <DesignButton garment={garment} className="mr-[5px] mb-[5px] h-13 px-5 text-lg shadow-[5px_5px_0_var(--pink)]" />
      </div>
    </div>
  )
}
