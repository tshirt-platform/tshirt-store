"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { DesignSide } from "@tshirt-platform/shared"
import { useCartStore } from "@/lib/cart/cart.store"
import { clearDraft } from "@/lib/design/draft"
import type { SideExport } from "@/lib/design/save"
import { friendlyError } from "@/lib/errors"
import { useNames } from "@/lib/names/names.store"
import { namesGroup, type SentNames } from "@/lib/names/order"
import type { Field } from "@/lib/names/types"
import type { GarmentContext } from "@/lib/print/garment"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { t } from "@/lib/texts"

/** Makes the print files of everyone on the list and puts the group in the cart, all of it or nothing */
export function useOrderNames(garment: GarmentContext, sides: SideExport[], fields: Field[]) {
  const router = useRouter()
  // The preview is made anew after every change of the design, and this with it
  const sent = useRef<SentNames>(new Map())
  /** How many pieces are done; null while nothing is being made */
  const [done, setDone] = useState<number | null>(null)

  async function order(pictureOf: (side: DesignSide) => Promise<Blob>) {
    const { list, groupId } = useNames.getState()
    const editing = groupId !== null
    const { canvas, draftId } = useDesignStore.getState()
    if (done !== null) return
    setDone(0)
    useEditorUi.setState({ saving: true })
    try {
      const items = await namesGroup({ groupId: list.id, list, garment, sides, fields, pictureOf, sent: sent.current, onDone: setDone })
      await useCartStore.getState().putGroup(list.id, items)
      toast.success(editing ? t("preview.buy.updated") : t("preview.buy.added"))
      if (draftId) clearDraft(garment.productId, draftId)
      if (useDesignStore.getState().canvas === canvas) router.push("/cart")
      // The list being typed for another group of this product stays
      if (!editing) useNames.getState().forget(garment.productId)
    } catch (e) {
      toast.error(friendlyError(e, t("save.failed")))
    } finally {
      setDone(null)
      useEditorUi.setState({ saving: false })
    }
  }

  return { done, order }
}
