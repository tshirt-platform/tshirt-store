import type * as Fabric from "fabric"
import type { Canvas, FabricObject } from "fabric"
import { useDesignStore } from "@/lib/store/design.store"
import { applyPrintClip, isUserObject, scaleGuides, selectColor } from "./constraints"
import { isText } from "./objects"

const SNAP_PX = 6
/** The field in the panel where the words of a text are typed */
export const TEXT_FIELD_ID = "design-text"

/** Square handles on the corners and one to turn; no stretching along one side */
export function styleControls(fabric: typeof Fabric): void {
  Object.assign(fabric.InteractiveFabricObject.ownDefaults, {
    borderColor: selectColor(),
    borderScaleFactor: 1.5,
    cornerColor: "#ffffff",
    cornerStrokeColor: selectColor(),
    cornerStyle: "rect",
    cornerSize: 12,
    touchCornerSize: 44,
    transparentCorners: false,
    lockScalingFlip: true,
    snapAngle: 45,
    snapThreshold: 4,
  })
}

/** Sticks to the vertical middle of the print area; true while it does */
function snapToCentre(canvas: Canvas, obj: FabricObject, middle: number): boolean {
  const centre = obj.getCenterPoint()
  if (Math.abs(centre.x - middle) > SNAP_PX / canvas.getZoom()) return false
  centre.x = middle
  obj.setPositionByOrigin(centre, "center", "center")
  return true
}

/** Keeps the store in step with what happens on the canvas */
export function listenToCanvas(canvas: Canvas): void {
  const store = () => useDesignStore.getState()
  const refresh = () => store().refresh()

  canvas.on("object:added", ({ target }) => {
    if (!isUserObject(target)) return
    target.setControlsVisibility({ ml: false, mr: false, mt: false, mb: false })
    const { layout } = store()
    if (layout && !target.clipPath) void applyPrintClip(target, layout)
    refresh()
  })
  canvas.on("before:render", () => scaleGuides(canvas))
  canvas.on("object:removed", refresh)
  canvas.on("selection:created", refresh)
  canvas.on("selection:updated", refresh)
  canvas.on("selection:cleared", refresh)

  canvas.on("object:moving", ({ target }) => {
    const { layout, setMoving } = store()
    setMoving(true, layout ? snapToCentre(canvas, target, layout.width / 2) : false)
    refresh()
  })
  for (const event of ["object:scaling", "object:rotating"] as const) {
    canvas.on(event, () => {
      store().setMoving(true)
      refresh()
    })
  }
  canvas.on("object:modified", () => {
    store().setMoving(false)
    refresh()
    store().saveSnapshot()
  })
  canvas.on("mouse:up", () => {
    store().setMoving(false)
    canvas.requestRenderAll()
  })
  canvas.on("mouse:dblclick", ({ target }) => {
    if (target && isText(target)) document.getElementById(TEXT_FIELD_ID)?.focus()
  })
}
