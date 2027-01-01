"use client"

import { Suspense, useMemo, useSyncExternalStore } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { motion } from "motion/react"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"
import { DiscountRows } from "@/components/discounts/DiscountRows"
import { Button } from "@/components/ui/button"
import { sumOf } from "@/lib/discounts/view"
import { formatVND } from "@/lib/format"
import { orderNumber } from "@/lib/orders/api"
import { paymentPath } from "@/lib/payments/api"
import { parseRememberedOrder, readRememberedOrder } from "@/lib/checkout/remembered"
import { t } from "@/lib/texts"
import { rich } from "@/lib/texts/rich"

const subscribe = () => () => {}

function SuccessContent() {
  const orderId = useSearchParams().get("orderId")
  // sessionStorage only exists in the browser; undefined marks the server render, before it is read
  const raw = useSyncExternalStore(subscribe, readRememberedOrder, () => undefined)
  const order = useMemo(
    () => (orderId && raw !== undefined ? parseRememberedOrder(raw, orderId) : null),
    [raw, orderId]
  )

  if (raw === undefined) return null

  // Only an order this browser just placed is confirmed here; anything else must go through the lookup
  if (!orderId || !order) {
    return (
      <div className="py-24 text-center">
        <p className="text-muted-foreground text-sm">{t("success.unknown")}</p>
        <Button asChild className="mt-4">
          <Link href={orderId ? `/orders/${encodeURIComponent(orderId)}` : "/orders"}>{t("success.lookup")}</Link>
        </Button>
      </div>
    )
  }

  const free = order.total === 0
  const discounts = order.discounts ?? []
  const other = Math.round(order.total - order.subtotal - order.shippingTotal + sumOf(discounts))
  const byTransfer = !free && order.payment !== "cod"
  const shown = order.displayId ? orderNumber(order.displayId) : orderId

  async function copy() {
    try {
      await navigator.clipboard.writeText(orderId ?? "")
      toast.success(t("success.copied"))
    } catch {
      toast.error(t("success.notCopied"))
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="flex flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="flex size-16 items-center justify-center rounded-full bg-leaf text-white"
        >
          <Check className="size-8" aria-hidden />
        </motion.div>
        <h1 className="mt-4 display text-6xl lg:text-8xl">{t("success.title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {byTransfer ? t("success.transfer") : free ? t("success.free") : t("success.cash")}
        </p>
        <button
          type="button"
          onClick={copy}
          className="mt-4 inline-flex items-center gap-2 border-[2.5px] border-line bg-white px-3 py-1.5 text-sm"
          aria-label={t("success.copy")}
        >
          <span>{rich("success.number", { number: <span className="font-mono font-semibold">{shown}</span> })}</span>
          <Copy className="size-3.5" aria-hidden />
        </button>
      </div>

      <div className="mt-8 space-y-5 inked bg-white p-5 text-sm">
        <ul className="space-y-3">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span className="min-w-0 truncate">{i.title} × {i.quantity}</span>
              <span className="shrink-0">{formatVND(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 border-t border-line pt-4">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t("money.subtotal")}</dt>
            <dd>{formatVND(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t("money.delivery")}</dt>
            <dd>{formatVND(order.shippingTotal)}</dd>
          </div>
          <DiscountRows discounts={discounts} other={other} />
          <div className="flex justify-between text-base font-semibold">
            <dt>{byTransfer || free ? t("money.total") : t("success.totalCash")}</dt>
            <dd>{formatVND(order.total)}</dd>
          </div>
          {byTransfer && (
            <>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t("success.transferFirst")}</dt>
                <dd>{formatVND(order.transferFirst)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t("success.later")}</dt>
                <dd>{formatVND(order.total - order.transferFirst)}</dd>
              </div>
            </>
          )}
        </dl>
        {order.address && (
          <div className="border-t border-line pt-4">
            <p className="font-semibold">{t("success.address")}</p>
            <p className="text-muted-foreground mt-1">
              {order.address.name} · {order.address.phone}
              <br />
              {[order.address.line, order.address.ward, order.address.province].filter(Boolean).join(", ")}
            </p>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {byTransfer && <Button asChild><Link href={paymentPath(orderId)}>{t("success.toTransfer")}</Link></Button>}
        <Button asChild variant={byTransfer ? "outline" : "default"}>
          <Link href={`/orders/${encodeURIComponent(orderId)}`}>{t("success.track")}</Link>
        </Button>
        <Button asChild variant="outline"><Link href="/products">{t("success.more")}</Link></Button>
      </div>
    </div>
  )
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={null}>
      <SuccessContent />
    </Suspense>
  )
}
