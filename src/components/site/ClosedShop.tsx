"use client"

import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { useShopStatus } from "./SiteProvider"

/** Above every page while no orders are taken: what the shop says about it */
export function ClosedBar() {
  const { open, notice } = useShopStatus()
  if (open) return null
  return (
    <div role="note" className="border-b-[2.5px] border-ink bg-ink px-4 py-2.5 text-center font-semibold text-pretty whitespace-pre-line text-white wrap-anywhere lg:px-8">
      {notice || t("closed.notice")}
    </div>
  )
}

/** The same where it stops someone, with what can still be done. `cart`: for someone who has something in it */
export function ClosedNote({ cart = false, className }: { cart?: boolean; className?: string }) {
  const { open, notice } = useShopStatus()
  if (open) return null
  return (
    <p role="note" className={cn("bg-sun px-4 py-3 font-semibold text-pretty whitespace-pre-line wrap-anywhere", className)}>
      {notice || t("closed.notice")} {cart ? t("closed.cart") : t("closed.still")}
    </p>
  )
}
