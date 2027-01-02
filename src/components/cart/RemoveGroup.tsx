"use client"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useQuantityTiers } from "@/hooks/useQuantityTiers"
import { selectCount, useCartStore } from "@/lib/cart/cart.store"
import { tierFor } from "@/lib/discounts/tiers"
import { t } from "@/lib/texts"

interface Props {
  open: boolean
  /** One line of the group, not all of it */
  single: boolean
  /** How many pieces would go */
  count: number
  onAnswer: (remove: boolean) => void
}

/** The discount by quantity that goes when so many pieces leave the cart; null when nothing is lost */
export function usePercentLost(count: number): number | null {
  const tiers = useQuantityTiers()
  const inCart = useCartStore(selectCount)
  const now = tierFor(tiers, inCart)
  const left = inCart - count
  return now && left > 0 && (tierFor(tiers, left)?.percent ?? 0) < now.percent ? now.percent : null
}

/** A group took a while to put together, and the discount may hang on it */
export function RemoveGroup({ open, single, count, onAnswer }: Props) {
  const percent = usePercentLost(count)
  const title = single ? t("cart.line.remove") : t("group.cart.remove")
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onAnswer(false)}>
      <DialogContent showCloseButton={false} className="inked gap-0 rounded-none bg-white p-6 text-base text-ink ring-0 sm:max-w-md">
        <DialogTitle className="display text-4xl">{title}</DialogTitle>
        <DialogDescription className="mt-3 text-base text-ink">
          {single ? t("group.cart.removeOne", { count }) : t("group.cart.removeText", { count })} {percent !== null && t("group.cart.losesTier", { percent })}
        </DialogDescription>
        <div className="mt-6 grid gap-2.5">
          <button type="button" onClick={() => onAnswer(false)} className="min-h-13 bg-ink px-5 font-semibold text-white">{t("group.cart.keep")}</button>
          <button type="button" onClick={() => onAnswer(true)} className="inked min-h-13 bg-white px-5 font-semibold hover:bg-sun">{title}</button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
