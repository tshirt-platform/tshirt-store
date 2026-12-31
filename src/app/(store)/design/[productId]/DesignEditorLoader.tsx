"use client"

import dynamic from "next/dynamic"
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
}

export function DesignEditorLoader({ garment, offered }: DesignEditorLoaderProps) {
  return <DesignEditorRoot garment={garment} offered={offered} />
}
