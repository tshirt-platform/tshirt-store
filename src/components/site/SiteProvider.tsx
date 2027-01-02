"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { fetchShopState, type ShopState } from "@/lib/site/client-state"
import { setDesignSettings } from "@/lib/site/design"
import { setSelling } from "@/lib/site/selling"
import type { Announcement, ShopStatus } from "@/lib/site/types"
import { setOverrides } from "@/lib/texts/overrides"

const Status = createContext<ShopStatus>({ open: true, notice: "" })

const Bar = createContext<Announcement | null>(null)

/** What the shop announces above its pages just now */
export const useAnnouncement = (): Announcement | null => useContext(Bar)

/** Whether the shop takes orders, and what it says about it when not */
export const useShopStatus = (): ShopStatus => useContext(Status)

function apply({ texts, selling, design }: ShopState): void {
  setOverrides(texts)
  setDesignSettings(design)
  setSelling(selling)
}

// With the 30 seconds of the server an edit is seen within a minute
const FRESH_MS = 30_000

/**
 * Gives the browser the shop's own texts before anything below is drawn, so that the first render is the same as
 * the server's. The layout is not asked for again when the visitor goes to another page, so an open tab asks for
 * itself: when it is used again or moves on, at most every half minute.
 */
export function SiteProvider({ state, children }: { state: ShopState; children: ReactNode }) {
  const [given, setGiven] = useState<ShopState | null>(null)
  const [status, setStatus] = useState(state.status)
  const [announcement, setAnnouncement] = useState(state.announcement)
  const path = usePathname()
  const askedAt = useRef(0)

  // While rendering and not in an effect: the children are drawn right after this
  if (given !== state) {
    setGiven(state)
    setStatus(state.status)
    setAnnouncement(state.announcement)
    // On the server they are in use already, for every visitor alike
    if (typeof window !== "undefined") apply(state)
  }

  useEffect(() => {
    askedAt.current = Date.now()
  }, [state])

  useEffect(() => {
    const left = new AbortController()
    const ask = async () => {
      if (document.hidden || Date.now() - askedAt.current < FRESH_MS) return
      askedAt.current = Date.now()
      const fresh = await fetchShopState(left.signal)
      if (!fresh || left.signal.aborted) return
      apply(fresh)
      setStatus(fresh.status)
      setAnnouncement(fresh.announcement)
    }
    void ask()
    document.addEventListener("visibilitychange", ask)
    return () => {
      left.abort()
      document.removeEventListener("visibilitychange", ask)
    }
  }, [path])

  return <Status value={status}><Bar value={announcement}>{children}</Bar></Status>
}
