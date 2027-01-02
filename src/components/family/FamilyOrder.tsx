"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import type { GroupSlot } from "@tshirt-platform/shared"
import { TierHint } from "@/components/discounts/TierHint"
import { ClosedNote } from "@/components/site/ClosedShop"
import { useOrderFamily } from "@/hooks/useOrderFamily"
import { useQuantityTiers } from "@/hooks/useQuantityTiers"
import { selectItems, useCartStore } from "@/lib/cart/cart.store"
import { memberOf } from "@/lib/cart/groups"
import { itemCount } from "@/lib/cart/line-item"
import { afterTier, tierFor } from "@/lib/discounts/tiers"
import { familyPrice } from "@/lib/family/order"
import { garmentFor } from "@/lib/family/place"
import { missingFor } from "@/lib/family/problems"
import type { Family } from "@/lib/family/types"
import { formatVND } from "@/lib/format"
import type { GarmentContext } from "@/lib/print/garment"
import { t } from "@/lib/texts"

interface Props {
  family: Family
  garments: GarmentContext[]
  slots: Map<string, GroupSlot> | null
  editing: boolean
}

/** What is still missing, the price, and the one button */
export function FamilyOrder({ family, garments, slots, editing }: Props) {
  const tiers = useQuantityTiers()
  const items = useCartStore(selectItems)
  const { done, order } = useOrderFamily(editing)
  // What was looked at is this: with another picture or size the tick is gone
  const shown = JSON.stringify([family.side, family.scale, family.square, family.people.map((p) => [p.key, p.name, p.productId, p.color, p.size, p.picture?.url])])
  const [checked, setChecked] = useState("")
  useEffect(() => {
    void useCartStore.getState().restore()
  }, [])

  const count = family.people.length
  const inCart = itemCount(items.filter((line) => memberOf(line)?.id !== family.groupId))
  const tier = tierFor(tiers, count + inCart)
  const price = familyPrice(family, garments)
  const missing = family.people.flatMap((person, i) => {
    const what = missingFor(person, garmentFor(person, garments))
    return what ? [t("family.todo", { name: person.name.trim() || t("family.someone", { number: i + 1 }), what })] : []
  })
  const ready = missing.length === 0 && slots !== null && price !== null
  const ticked = checked === shown

  return (
    <div className="grid gap-4">
      <TierHint tiers={tiers} count={count + inCart} inCart={inCart} piece={t("noun.product")} />
      {missing.length > 0 && (
        <ul role="status" className="grid gap-1 border-l-[5px] border-ink pl-3 text-[15px]">
          {missing.map((text, i) => <li key={`${i}${text}`}>{text}</li>)}
        </ul>
      )}
      <label className="flex min-h-11 items-start gap-3 font-semibold">
        <input type="checkbox" disabled={!ready || done !== null} checked={ticked && ready} onChange={(e) => setChecked(e.target.checked ? shown : "")} className="mt-0.5 size-6 shrink-0 accent-ink" />
        {t("family.checked")}
      </label>
      <p className="text-[15px] text-ink-2">{t("family.noExchange")}</p>
      <ClosedNote cart />
      <div className="sticky bottom-0 z-20 -mx-4 flex items-center gap-5 border-t-[2.5px] border-ink bg-white px-4 pt-3 pr-6 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:-mx-8 lg:px-8">
        {price && (
          <p className="leading-tight">
            <span className="block text-sm text-ink-2">{t("family.total", { count })}{tier && ` − ${tier.percent}%`}</span>
            <strong className="text-xl font-semibold whitespace-nowrap tabular-nums">{price.from && `${t("price.from")} `}{formatVND(afterTier(price.total, tier))}</strong>
          </p>
        )}
        <button type="button" disabled={!ready || !ticked || done !== null} title={ready && !ticked ? t("family.missing.check") : undefined} onClick={() => void order()}
          className="flex h-14 flex-1 items-center justify-center gap-2 bg-ink px-2 text-lg leading-tight font-semibold text-white shadow-[6px_6px_0_var(--pink)] active:translate-[3px] active:shadow-[3px_3px_0_var(--pink)] disabled:bg-ink-2 disabled:shadow-none">
          {done !== null && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {done !== null ? t("family.making", { done, count }) : editing ? t("family.update.cart") : t("family.add.cart")}
        </button>
      </div>
    </div>
  )
}
