"use client"

import Link from "next/link"
import { Loader2, RefreshCw } from "lucide-react"
import { DiscountRows } from "@/components/discounts/DiscountRows"
import { Button } from "@/components/ui/button"
import { OrderItems } from "@/components/orders/OrderItems"
import { OrderLookupForm } from "@/components/orders/OrderLookupForm"
import { OrderStage } from "@/components/orders/OrderStage"
import { ProgressTracker } from "@/components/orders/ProgressTracker"
import { ReachShop } from "@/components/orders/ReachShop"
import { sumOf } from "@/lib/discounts/view"
import { formatVND } from "@/lib/format"
import { useTrackedOrder } from "@/hooks/useTrackedOrder"
import { orderLabel } from "@/lib/orders/api"
import { paymentPath } from "@/lib/payments/api"
import { boughtOf } from "@/lib/orders/artwork"
import {
  deriveProgress,
  paymentLines,
  paymentMethodLabel,
  trackingNumbers,
} from "@/lib/orders/status"
import type { Contact } from "@/lib/site/types"
import { t } from "@/lib/texts"

/** An order of this browser, or the form to look it up. `contact`: how to reach the shop about one that was cancelled */
export function OrderView({ id, contact }: { id: string; contact: Contact }) {
  const { order, error, refreshing, refresh, open, unknown } = useTrackedOrder(id)

  if (!order && !error && !unknown) {
    return (
      <div className="flex justify-center py-24" role="status" aria-label={t("order.loading")}>
        <Loader2 className="size-6 animate-spin" aria-hidden />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <h1 className="display text-6xl lg:text-8xl">{t("order.ask.title")}</h1>
        <p className="text-muted-foreground mt-1 mb-6 text-sm">
          {error ?? t("order.ask.advice")}
        </p>
        <OrderLookupForm
          initialOrder={id}
          onFound={(found, email) => {
            open(found, email)
            window.scrollTo(0, 0)
          }}
        />
      </div>
    )
  }

  const progress = deriveProgress(order.jobs, order.payment.transfer?.waiting, order.canceled)
  const tracking = trackingNumbers(order.jobs)
  const address = order.shipping_address
  const payNow = order.payment.transfer?.waiting === true && !progress.cancelled

  const title = t("order.title", { number: orderLabel(order) })

  return (
    <>
      {progress.cancelled ? (
        <section className="mx-auto max-w-3xl px-4 pt-8">
          <h1 className="display mb-6 text-6xl lg:text-8xl">{title}</h1>
          <div className="inked bg-white p-5">
            <ProgressTracker progress={progress} />
            <ReachShop contact={contact} />
          </div>
        </section>
      ) : (
        <OrderStage title={title} progress={progress} items={boughtOf(order.items, order.jobs)} tracking={tracking} />
      )}
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <p>{t("order.date", { date: new Intl.DateTimeFormat("vi-VN", { dateStyle: "long" }).format(new Date(order.created_at)) })}</p>
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing}>
            <RefreshCw className={refreshing ? "size-4 animate-spin" : "size-4"} aria-hidden />
            {t("order.refresh")}
          </Button>
          {error && <p role="alert" className="w-full text-sm text-destructive">{t("order.notRefreshed", { reason: error })}</p>}
        </header>

        {payNow && (
          <section className="flex flex-wrap items-center justify-between gap-3 border-[2.5px] border-ink bg-sun p-4">
            <p className="font-semibold">{paymentLines(order.payment)[0]}</p>
            <Button asChild><Link href={paymentPath(order.id)}>{t("order.transfer")}</Link></Button>
          </section>
        )}

        <section className="inked bg-white p-5">
          <h2 className="mb-4 display text-3xl">{t("order.items")}</h2>
          <OrderItems items={order.items} jobs={order.jobs} />
          <dl className="mt-5 space-y-1.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("money.subtotal")}</dt>
              <dd>{formatVND(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("money.delivery")}</dt>
              <dd>{formatVND(order.shipping_total)}</dd>
            </div>
            <DiscountRows discounts={order.discounts ?? []} other={(order.adjustment ?? 0) + sumOf(order.discounts ?? [])} />
            <div className="flex justify-between text-base font-semibold">
              <dt>{t("money.total")}</dt>
              <dd>{formatVND(order.total)}</dd>
            </div>
          </dl>
        </section>

        <div className="grid gap-6 sm:grid-cols-2">
          <section className="inked bg-white p-5 text-sm">
            <h2 className="mb-2 display text-3xl">{t("order.address")}</h2>
            {address ? (
              <p className="text-muted-foreground">
                {address.name} · {address.phone}
                <br />
                {[address.line, address.ward, address.province].filter(Boolean).join(", ")}
              </p>
            ) : (
              <p className="text-muted-foreground">{t("order.noAddress")}</p>
            )}
            {order.note && <p className="text-muted-foreground mt-2">{t("order.note", { note: order.note })}</p>}
          </section>
          <section className="inked bg-white p-5 text-sm">
            <h2 className="mb-2 display text-3xl">{t("order.payment")}</h2>
            <p className="text-muted-foreground">
              {paymentMethodLabel(order.payment.method)}
              {paymentLines(order.payment, progress.step === 3, progress.cancelled).map((line) => <span key={line} className="block">{line}</span>)}
            </p>
          </section>
        </div>

        <p className="text-center text-sm">
          <Link href="/orders" className="text-muted-foreground underline">
            {t("order.another")}
          </Link>
        </p>
      </div>
    </>
  )
}
