"use client"

import { useEffect, useState } from "react"
import { friendlyError } from "@/lib/errors"
import { fetchTransferPayment, type TransferPayment } from "@/lib/payments/api"
import { t } from "@/lib/texts"

const OFTEN_MS = 4_000
/** Someone who left the page open overnight should not keep asking every few seconds */
const PATIENT_AFTER_MS = 15 * 60_000
const SELDOM_MS = 20_000

export const nextCheck = (openFor: number) => (openFor < PATIENT_AFTER_MS ? OFTEN_MS : SELDOM_MS)

/** One order's transfer, asked again and again until the money is there. Undefined until the first answer */
export function useTransferPayment(orderId: string) {
  const [payment, setPayment] = useState<TransferPayment | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const opened = Date.now()
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let asking = false

    async function check() {
      clearTimeout(timer)
      if (asking) return
      asking = true
      let again = true
      try {
        const found = await fetchTransferPayment(orderId)
        if (!live) return
        setPayment(found)
        setError(null)
        again = found?.status === "waiting" || found?.status === "partial"
      } catch (e) {
        if (live) setError(friendlyError(e, t("transfer.error.check")))
      } finally {
        asking = false
        // Coming back from the banking app asks at once, see below
        if (live && again && !document.hidden) timer = setTimeout(check, nextCheck(Date.now() - opened))
        settled = !again
      }
    }

    let settled = false
    const onVisible = () => {
      if (!document.hidden && !settled) void check()
    }
    document.addEventListener("visibilitychange", onVisible)
    void check()
    return () => {
      live = false
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [orderId, attempt])

  return { payment, error, retry: () => setAttempt((n) => n + 1) }
}
