"use client"

import { useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { friendlyError } from "@/lib/errors"
import { lookupOrder, recallLookup, rememberLookup, type TrackedOrder } from "@/lib/orders/api"
import { deriveProgress } from "@/lib/orders/status"
import { t } from "@/lib/texts"

/** Ten lookups in ten minutes are allowed per address, which a household or an office shares */
const CHECK_EVERY_MS = 4 * 60 * 1000

const subscribe = () => () => {}
const reason = (e: unknown) => friendlyError(e, t("lookup.error.failed"))

/** An order opened with the email remembered in this tab. Once shown it stays, whatever happens to later lookups */
export function useTrackedOrder(id: string) {
  // sessionStorage only exists in the browser: undefined on the server, then the email or null
  const remembered = useSyncExternalStore(subscribe, () => recallLookup(id), () => undefined)
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const opened = order !== null

  const open = useCallback((found: TrackedOrder, email: string) => {
    rememberLookup(found.id, email)
    setOrder(found)
    setError(null)
  }, [])

  useEffect(() => {
    // The form has just looked it up: no need to spend another lookup
    if (!remembered || opened) return
    let live = true
    lookupOrder({ order: id, email: remembered }).then(
      (found) => live && open(found, remembered),
      (e: unknown) => live && setError(reason(e))
    )
    return () => {
      live = false
    }
  }, [id, remembered, opened, open])

  const progress = order && deriveProgress(order.jobs, order.payment.transfer?.waiting)
  const moving = progress !== null && !progress.cancelled && progress.step < 3
  useEffect(() => {
    if (!moving) return
    // The shop moves the order on while the page is open. Quietly: a missed check changes nothing on screen
    const timer = setInterval(() => {
      const email = recallLookup(id)
      if (email && !document.hidden) lookupOrder({ order: id, email }).then(setOrder, () => {})
    }, CHECK_EVERY_MS)
    return () => clearInterval(timer)
  }, [moving, id])

  async function refresh() {
    const email = recallLookup(id)
    if (!email) return
    setRefreshing(true)
    try {
      open(await lookupOrder({ order: id, email }), email)
    } catch (e) {
      setError(reason(e))
    } finally {
      setRefreshing(false)
    }
  }

  return { order, error, refreshing, refresh, open, unknown: remembered === null }
}
