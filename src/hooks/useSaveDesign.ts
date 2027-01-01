"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { DesignSide } from "@tshirt-platform/shared"
import { useCartStore } from "@/lib/cart/cart.store"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { collectSides } from "@/lib/design/collect"
import { clearDraft } from "@/lib/design/draft"
import { buildCartMetadata, type UploadedSide } from "@/lib/design/save"
import { newDesignId, uploadDesignFile, uploadDesignScene } from "@/lib/design/upload"
import { friendlyError } from "@/lib/errors"
import { capital, nounOf, PRINT_BROKEN_MESSAGE, sizeText } from "@/lib/print/garment-words"
import { t } from "@/lib/texts"

/**
 * Exports every side at print size, uploads it and puts the design in the cart. Runs from the preview
 * screen, which also makes the picture that stands for each side in the cart and on the work order.
 */
export function useSaveDesign() {
  const router = useRouter()
  const [working, setWorking] = useState(false)

  const save = useCallback(async (pictureOf: (side: DesignSide) => Promise<Blob>) => {
    const state = useDesignStore.getState()
    const { canvas, garment } = state
    if (!canvas || !garment) return

    if (garment.printBroken) {
      toast.error(PRINT_BROKEN_MESSAGE)
      return
    }
    const editing = garment.editLineItemId !== null
    if (!garment.size || (!garment.variantId && !editing)) {
      toast.error(
        garment.size && garment.variants.length > 0
          ? t("preview.buy.noVariant", { noun: capital(nounOf(garment.shirtType)), color: garment.color.name, size: sizeText(garment.size) })
          : t("preview.buy.nothingChosen")
      )
      return
    }

    setWorking(true)
    useEditorUi.setState({ saving: true })
    try {
      const sides = await collectSides()
      if (!sides) return
      if (sides.length === 0) {
        toast.error(t("save.empty"))
        return
      }

      const designId = newDesignId()
      const uploaded: UploadedSide[] = []
      for (const side of sides) {
        const ref = { designId, side: side.side as DesignSide }
        const [pngUrl, jsonUrl, previewUrl] = await Promise.all([
          uploadDesignFile(side.png, { ...ref, kind: "png" }),
          uploadDesignScene(side.json, ref),
          uploadDesignFile(await pictureOf(side.side), { ...ref, kind: "jpg" }),
        ])
        uploaded.push({ side: side.side, pngUrl, jsonUrl, previewUrl })
      }

      const metadata = buildCartMetadata(garment, uploaded)
      useDesignStore.getState().setSavedDesign(metadata)

      const cart = useCartStore.getState()
      if (garment.editLineItemId) {
        await cart.replaceDesign(garment.editLineItemId, metadata as unknown as Record<string, unknown>)
        toast.success(t("preview.buy.updated"))
      } else {
        await cart.addDesign({
          variantId: garment.variantId as string,
          quantity: garment.quantity,
          metadata: metadata as unknown as Record<string, unknown>,
        })
        toast.success(t("preview.buy.added"))
      }
      // Another design saved for later stays; only the one that was just put in the cart is done with
      if (state.draftId) clearDraft(garment.productId, state.draftId)
      // Someone who has left meanwhile is not pulled away from what they do now
      if (useDesignStore.getState().canvas === canvas) router.push("/cart")
    } catch (e) {
      toast.error(friendlyError(e, t("save.failed")))
    } finally {
      setWorking(false)
      useEditorUi.setState({ saving: false })
    }
  }, [router])

  return { working, save }
}
