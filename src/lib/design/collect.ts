import type { Canvas } from "fabric"
import { toast } from "sonner"
import type { DesignStoreState } from "@/lib/store/design-state"
import { useDesignStore } from "@/lib/store/design.store"
import { sideProblems } from "./side-problems"
import { exportSides, type SideExport } from "./save"

type OnStart = (design: DesignStoreState) => void

/**
 * Every side that has content, exported from the canvas. Returns null while the editor is not
 * ready or already exporting, and an empty list for a blank design (the caller tells the customer).
 * A smaller multiplier gives a screen-sized picture instead of the print file. `onStart` sees the design
 * exactly as it is exported: it may have to wait for a scene to load, and change again before the export ends.
 */
export async function collectSides(multiplier?: number, onStart?: OnStart): Promise<SideExport[] | null> {
  const { canvas, garment, exporting, exportAlone } = useDesignStore.getState()
  if (!canvas || !garment || exporting) return null
  return exportAlone(() => exportNow(canvas, multiplier, onStart))
}

async function exportNow(canvas: Canvas, multiplier?: number, onStart?: OnStart): Promise<SideExport[]> {
  if (useDesignStore.getState().canvas !== canvas) throw new Error("The editor was closed")
  useDesignStore.getState().commitSide()
  const s = useDesignStore.getState()
  if (!s.garment) throw new Error("Editor is not ready")
  const currentJson = s.side === "front" ? s.frontJson : s.backJson
  if (!currentJson) throw new Error("Editor is not ready")

  onStart?.(s)
  return exportSides(
    canvas,
    s.garment,
    { front: s.frontJson, back: s.backJson },
    { side: s.side, json: currentJson },
    multiplier
  )
}

export const EMPTY_DESIGN_MESSAGE = "Thiết kế đang trống. Hãy thêm chữ hoặc hình ảnh trước khi tiếp tục."

/** Things the customer should know before the design is printed */
export function warnAboutProblems(sides: SideExport[]): void {
  const { garment } = useDesignStore.getState()
  if (garment) for (const message of sideProblems(sides, garment)) toast.warning(message)
}
