"use client"

import { useEffect, useRef, useState } from "react"
import type { Canvas } from "fabric"
import { usePinch } from "@/hooks/usePinch"
import { useAddToDesign } from "@/hooks/useAddToDesign"
import { useEditorCamera } from "@/hooks/useEditorCamera"
import { selectColor } from "@/lib/canvas/constraints"
import { listenToCanvas, styleControls } from "@/lib/canvas/interaction"
import { applyScene } from "@/lib/canvas/scene"
import { useDesignStore } from "@/lib/store/design.store"
import { t } from "@/lib/texts"

/** The shirt being worked on. Fills the whole screen; bars and panels float above it */
export default function DesignCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const { addPicture } = useAddToDesign()
  // Handed to the error boundary. Unsaid, the customer would sit before an empty table
  const [failure, setFailure] = useState<{ error: unknown } | null>(null)
  if (failure) throw failure.error
  useEditorCamera(containerRef)
  usePinch(containerRef)

  useEffect(() => {
    let canvas: Canvas | null = null
    // StrictMode mounts, unmounts and mounts again; each run owns its own flag
    let cancelled = false
    const { setCanvas, saveSnapshot } = useDesignStore.getState()

    async function init() {
      const fabric = await import("fabric")
      const { layout, garment } = useDesignStore.getState()
      const box = containerRef.current
      if (cancelled || !canvasRef.current || !box || !layout || !garment) return

      styleControls(fabric)
      canvas = new fabric.Canvas(canvasRef.current, {
        width: box.clientWidth,
        height: box.clientHeight,
        backgroundColor: "transparent",
        preserveObjectStacking: true,
        selectionColor: `${selectColor()}14`,
        selectionBorderColor: selectColor(),
      })
      await applyScene(canvas, layout, garment.color)
      if (cancelled) return
      listenToCanvas(canvas)
      setCanvas(canvas)
      saveSnapshot()
    }

    init().catch((err: unknown) => {
      // Building the scene on a canvas disposed mid-flight is expected in StrictMode
      if (!cancelled) setFailure({ error: err })
    })
    return () => {
      cancelled = true
      void canvas?.dispose()
      setCanvas(null)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label={t("editor.canvas", { layers: t("tool.layers") })}
      className="absolute inset-0 overflow-hidden"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
        if (file) void addPicture(file)
      }}
    >
      <canvas ref={canvasRef} />
    </div>
  )
}
