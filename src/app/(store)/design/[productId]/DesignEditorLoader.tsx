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
  return <DesignEditorRoot garment={garment} />
}
