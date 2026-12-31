"use client"

import dynamic from "next/dynamic"
import type { GarmentContext } from "@/lib/print/garment"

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
}

export function DesignEditorLoader({ garment }: DesignEditorLoaderProps) {
  // A new editor for each design: one that is reused could keep the art of the design before
  return <DesignEditorRoot key={`${garment.productId}|${garment.editLineItemId ?? ""}`} garment={garment} />
}
