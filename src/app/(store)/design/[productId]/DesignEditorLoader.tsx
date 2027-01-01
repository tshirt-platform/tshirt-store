"use client"

import dynamic from "next/dynamic"
import type { PictureOffer } from "@/lib/ai-pictures/offer"
import type { GarmentContext } from "@/lib/print/garment"
import type { OfferedTemplates } from "@/lib/store/templates.store"

const DesignEditorRoot = dynamic(
  () => import("@/components/design-editor/DesignEditorRoot"),
  {
    ssr: false,
    loading: () => (
      <p role="status" className="grid h-dvh place-items-center bg-stage font-semibold">
        Đang trải vải ra bàn…
      </p>
    ),
  }
)

interface DesignEditorLoaderProps {
  garment: GarmentContext
  offered: OfferedTemplates
  pictures: PictureOffer
}

export function DesignEditorLoader({ garment, offered, pictures }: DesignEditorLoaderProps) {
  // A new editor for each design: one that is reused could keep the art of the design before
  return <DesignEditorRoot key={`${garment.productId}|${garment.editLineItemId ?? ""}`} garment={garment} offered={offered} pictures={pictures} />
}
