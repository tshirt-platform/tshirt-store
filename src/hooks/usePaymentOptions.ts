"use client"

import { useEffect, useState } from "react"
import { friendlyError } from "@/lib/errors"
import { listPaymentOptions, type PayMethod, type PaymentOption } from "@/lib/payments/api"
import { t } from "@/lib/texts"

/**
 * The ways to pay the shop offers now, and the one the customer picked: the first until they choose. `ahead` leaves
 * out paying on delivery, unless the shop has nothing else.
 */
export function usePaymentOptions(ahead: boolean) {
  const [offered, setOffered] = useState<PaymentOption[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [picked, choose] = useState<PayMethod | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    listPaymentOptions().then(
      (list) => {
        if (!live) return
        setOffered(list)
        setError(null)
      },
      (e: unknown) => live && setError(friendlyError(e, t("checkout.error.payment")))
    )
    return () => {
      live = false
    }
  }, [attempt])

  const inAdvance = offered?.filter((o) => o.id !== "cod") ?? []
  const options = ahead && inAdvance.length > 0 ? inAdvance : offered
  const chosen = options?.find((o) => o.id === picked) ?? options?.[0] ?? null
  return { options, withoutCash: options !== offered && inAdvance.length < (offered?.length ?? 0), error, chosen, choose, reload: () => setAttempt((n) => n + 1) }
}
