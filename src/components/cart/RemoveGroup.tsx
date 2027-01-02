"use client"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useQuantityTiers } from "@/hooks/useQuantityTiers"
import { selectCount, useCartStore } from "@/lib/cart/cart.store"
import { tierFor } from "@/lib/discounts/tiers"
import { t } from "@/lib/texts"

interface Props {
  open: boolean
  /** How many pieces would go */
  count: number
  onAnswer: (remove: boolean) => void
}

/** A group took a while to put together, and the discount may hang on it */
export function RemoveGroup({ open, count, onAnswer }: Props) {
  const tiers = useQuantityTiers()
  const inCart = useCartStore(selectCount)
  const now = tierFor(tiers, inCart)
  const left = inCart - count
  const loses = now && left > 0 && (tierFor(tiers, left)?.percent ?? 0) < now.percent
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onAnswer(false)}>
      <DialogContent showCloseButton={false} className="inked gap-0 rounded-none bg-white p-6 text-base text-ink ring-0 sm:max-w-md">
        <DialogTitle className="display text-4xl">{t("group.cart.remove")}</DialogTitle>
        <DialogDescription className="mt-3 text-base text-ink">
          {t("group.cart.removeText", { count })} {loses && t("group.cart.losesTier", { percent: now.percent })}
        </DialogDescription>
        <div className="mt-6 grid gap-2.5">
          <button type="button" onClick={() => onAnswer(false)} className="min-h-13 bg-ink px-5 font-semibold text-white">{t("group.cart.keep")}</button>
          <button type="button" onClick={() => onAnswer(true)} className="inked min-h-13 bg-white px-5 font-semibold hover:bg-sun">{t("group.cart.remove")}</button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
