"use client"

import { Loader2 } from "lucide-react"
import { afterTier, type QuantityTier } from "@/lib/discounts/tiers"
import { formatVND } from "@/lib/format"
import { unitPrice, type GarmentContext } from "@/lib/print/garment"

interface Props {
  garment: GarmentContext
  /** The discount by quantity these pieces get together with those in the cart */
  tier: QuantityTier | null
  working: boolean
  onAdd: () => void
}

/** Price and the one button that matters, always in reach */
export function BuyBar({ garment, tier, working, onAdd }: Props) {
  const price = unitPrice(garment)
  const editing = garment.editLineItemId !== null
  const label = garment.printBroken ? "Tạm chưa đặt được" : editing ? "Cập nhật giỏ hàng" : garment.size ? "Thêm vào giỏ" : "Chọn size trước"
  return (
    <div className="flex items-center gap-5 border-t-[2.5px] border-ink bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pr-6 pt-3 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 lg:px-10 lg:pb-6 lg:pt-4">
      {!editing && price !== null && (
        <p className="leading-tight">
          <span className="block text-sm text-ink-2">{formatVND(price)} × {garment.quantity}{tier && ` − ${tier.percent}%`}</span>
          <strong className="whitespace-nowrap text-xl font-semibold tabular-nums">{formatVND(afterTier(price * garment.quantity, tier))}</strong>
        </p>
      )}
      <button
        type="button"
        disabled={working || garment.printBroken || (!editing && (!garment.size || price === null))}
        onClick={onAdd}
        className="flex h-14 flex-1 items-center justify-center gap-2 bg-ink text-lg font-semibold text-white shadow-[6px_6px_0_var(--pink)] transition-[translate,box-shadow] duration-100 active:translate-[3px] active:shadow-[3px_3px_0_var(--pink)] disabled:bg-ink-2 disabled:shadow-none"
      >
        {working && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {working ? "Đang lưu bản in…" : label}
      </button>
    </div>
  )
}
