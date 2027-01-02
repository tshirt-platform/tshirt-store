"use client"

import { Loader2, Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { clampQuantity, type CartLine } from "@/lib/cart/line-item"
import { maxQuantity } from "@/lib/site/selling"
import { t } from "@/lib/texts"

/** How many of one line, changed a piece at a time */
export function LineQuantity({ line, busy, onQuantity }: { line: CartLine; busy: boolean; onQuantity: (quantity: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon"
        className="size-11"
        disabled={busy || line.quantity <= 1}
        onClick={() => onQuantity(clampQuantity(line.quantity - 1))}
        aria-label={t("cart.line.less")}
      >
        <Minus className="size-3.5" />
      </Button>
      <span className="w-10 text-center text-sm tabular-nums" aria-label={t("cart.line.quantity")}>
        {busy ? <Loader2 className="mx-auto size-4 animate-spin" /> : line.quantity}
      </span>
      <Button
        variant="outline"
        size="icon"
        className="size-11"
        disabled={busy || line.quantity >= maxQuantity()}
        onClick={() => onQuantity(clampQuantity(line.quantity + 1))}
        aria-label={t("cart.line.more")}
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  )
}
