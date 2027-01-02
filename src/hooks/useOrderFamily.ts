"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useCartStore } from "@/lib/cart/cart.store"
import { friendlyError } from "@/lib/errors"
import { forgetFamily } from "@/lib/family/draft"
import { useFamily } from "@/lib/family/family.store"
import { groupItems, type SentFiles } from "@/lib/family/order"
import { t } from "@/lib/texts"

/** Makes the print files of everyone and puts the group in the cart, all of it or nothing */
export function useOrderFamily(editing: boolean) {
  const router = useRouter()
  const sent = useRef<SentFiles>(new Map())
  /** How many people are done; null while nothing is being made */
  const [done, setDone] = useState<number | null>(null)

  async function order() {
    const { family, garments } = useFamily.getState()
    if (!family || done !== null) return
    setDone(0)
    useFamily.setState({ ordering: true })
    try {
      const items = await groupItems(family, garments, sent.current, setDone)
      await useCartStore.getState().putGroup(family.groupId, items)
      toast.success(editing ? t("preview.buy.updated") : t("preview.buy.added"))
      const here = useFamily.getState().family?.groupId === family.groupId
      if (here) {
        // Leaving the page must not keep it once more
        useFamily.getState().close()
        router.push("/cart")
      }
      if (!editing) await forgetFamily()
    } catch (e) {
      toast.error(friendlyError(e, t("family.error.save")))
    } finally {
      setDone(null)
      useFamily.setState({ ordering: false })
    }
  }

  return { done, order }
}
