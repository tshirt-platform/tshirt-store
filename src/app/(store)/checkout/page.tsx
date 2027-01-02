"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CheckoutForm, type SubmittedAddress } from "@/components/checkout/CheckoutForm"
import { CheckoutSummary } from "@/components/checkout/CheckoutSummary"
import { PaymentMethods } from "@/components/checkout/PaymentMethods"
import { ShippingChoices } from "@/components/checkout/ShippingChoices"
import { ClosedNote } from "@/components/site/ClosedShop"
import { useShopStatus } from "@/components/site/SiteProvider"
import { useCartStore, selectItems } from "@/lib/cart/cart.store"
import { paidAheadFrom } from "@/lib/cart/groups"
import { cartTotals } from "@/lib/cart/totals"
import { placeOrder } from "@/lib/checkout/api"
import type { CheckoutFormValues } from "@/lib/checkout/schema"
import { friendlyError } from "@/lib/errors"
import { splitTotal } from "@/lib/payments/amounts"
import { useDelivery } from "@/hooks/useDelivery"
import { usePaymentOptions } from "@/hooks/usePaymentOptions"
import { usePlacedOrder } from "@/hooks/usePlacedOrder"
import { t } from "@/lib/texts"

const FORM_ID = "checkout-form"

export default function CheckoutPage() {
  const router = useRouter()
  const status = useCartStore((s) => s.status)
  const cart = useCartStore((s) => s.cart)
  const pending = useCartStore((s) => s.pending > 0)
  const placedCartId = useCartStore((s) => s.placedCartId)
  const items = useCartStore(selectItems)
  const { show, open } = usePlacedOrder()

  const delivery = useDelivery()
  const [email, setEmail] = useState<string | null>(null)
  const paidAhead = paidAheadFrom(items)
  const pay = usePaymentOptions(paidAhead !== null)
  const { open: taking } = useShopStatus()
  const [submitting, setSubmitting] = useState(false)
  // Once the order exists the cart is emptied; that must not bounce the customer back to /cart
  const [placed, setPlaced] = useState(false)
  const opening = useRef(false)

  useEffect(() => {
    void useCartStore.getState().hydrate()
  }, [])

  useEffect(() => {
    if (status !== "ready" || items.length > 0 || placed || opening.current) return
    if (!placedCartId) return router.replace("/cart")
    // The order went through but its answer got lost, and the customer came back or reloaded the page
    opening.current = true
    void open(placedCartId).then((shown) => {
      if (!shown) router.replace("/cart")
    })
  }, [status, items.length, placed, placedCartId, open, router])

  const totals = cart ? cartTotals(cart, true) : null
  // The total is only known once the server has the way of delivery
  const total = totals && delivery.onCart && !pending ? totals.total : null

  async function submit(form: CheckoutFormValues, names: SubmittedAddress) {
    if (!cart || !delivery.id || !pay.chosen || total === null) return
    setSubmitting(true)
    try {
      const order = await placeOrder({ cartId: cart.id, form, shippingOptionId: delivery.id, payment: pay.chosen, total, ...names })
      setPlaced(true)
      show(cart.id, order)
    } catch (e) {
      toast.error(friendlyError(e, t("checkout.error.order")))
      setSubmitting(false)
      // The shop may just have switched this way to pay off, or changed the deposit
      pay.reload()
      // ... or changed a discount: the amounts on screen have to be the new ones
      void useCartStore.getState().hydrate()
    }
  }

  if (status === "error") {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center">
        <p className="text-sm text-destructive">{t("cart.error.load")}</p>
        <Button variant="outline" onClick={() => void useCartStore.getState().hydrate()}>{t("checkout.retry")}</Button>
      </div>
    )
  }

  // After the order the cart is empty on purpose; keep the page (and its overlay) until the success page loads
  if (items.length === 0 && !placed) {
    return <p className="text-muted-foreground py-24 text-center text-sm">{t("checkout.loading")}</p>
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <h1 className="mb-6 display text-6xl lg:text-8xl">{t("checkout.title")}</h1>
      <ClosedNote cart className="mb-6" />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-8">
          <CheckoutForm id={FORM_ID} disabled={submitting} onSubmit={submit} onEmail={setEmail} />

          <section className="space-y-3">
            <h2 className="display text-3xl">{t("checkout.shipping")}</h2>
            {delivery.error && (
              <p role="alert" className="text-sm text-destructive">{delivery.error}</p>
            )}
            {!delivery.choices && !delivery.error && (
              <p className="text-muted-foreground text-sm">{t("checkout.shipping.loading")}</p>
            )}
            {delivery.choices?.length === 0 && (
              <p className="text-sm text-destructive">{t("checkout.shipping.none")}</p>
            )}
            {delivery.choices && delivery.choices.length > 0 && (
              <ShippingChoices choices={delivery.choices} value={delivery.id} onChange={delivery.choose} />
            )}
          </section>

          <section className="space-y-3">
            <h2 className="display text-3xl">{t("checkout.payment")}</h2>
            {pay.error && (
              <p role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
                {pay.error}
                <Button type="button" variant="outline" size="sm" onClick={pay.reload}>{t("checkout.retry")}</Button>
              </p>
            )}
            {!pay.options && !pay.error && <p className="text-muted-foreground text-sm">{t("checkout.payment.loading")}</p>}
            {pay.options?.length === 0 && <p className="text-sm text-destructive">{t("checkout.payment.none")}</p>}
            {pay.withoutCash && paidAhead !== null && total !== 0 && <p className="bg-sun px-3 py-2.5 text-[15px]">{t("group.payAhead", { from: paidAhead })}</p>}
            {total === 0 && <p className="text-sm">{t("checkout.payment.free")}</p>}
            {pay.options && total !== 0 && <PaymentMethods options={pay.options} value={pay.chosen?.id ?? null} onChange={pay.choose} total={total} />}
          </section>
        </div>

        {totals && (
          <CheckoutSummary
            items={items}
            totals={totals}
            pending={pending}
            email={email}
            formId={FORM_ID}
            split={pay.chosen && total !== null ? splitTotal(pay.chosen, total) : null}
            submitting={submitting}
            canSubmit={taking && total !== null && pay.chosen !== null}
          />
        )}
      </div>

      {submitting && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-background/80 backdrop-blur-sm" role="status">
          <Loader2 className="size-8 animate-spin" aria-hidden />
          <p className="text-sm font-semibold">{t("checkout.working")}</p>
        </div>
      )}
    </div>
  )
}
