import type { StaticCanvas } from "fabric"
import { isUserObject } from "@/lib/canvas/constraints"

/**
 * Fabric draws a clipped object from a cached picture of limited size, so large words would be enlarged
 * into the print file. The file is cut at the print area anyway: without clip and cache, every object is
 * drawn straight from its font or its picture, at full resolution.
 */
export async function withoutCaches<T>(canvas: StaticCanvas, draw: () => Promise<T>): Promise<T> {
  const before = canvas.getObjects().filter(isUserObject).map((obj) => ({ obj, clipPath: obj.clipPath, objectCaching: obj.objectCaching }))
  before.forEach(({ obj }) => obj.set({ clipPath: undefined, objectCaching: false }))
  try {
    return await draw()
  } finally {
    before.forEach(({ obj, ...was }) => obj.set({ ...was, dirty: true }))
  }
}
