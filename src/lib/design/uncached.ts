import type { Canvas, FabricObject } from "fabric"

/** 16 megapixels: the largest canvas an iPhone allows. Fabric's own limit is 2 */
const LARGEST = { perfLimitSizeTotal: 16_000_000, maxCacheSideLimit: 4600 }

/**
 * Fabric draws objects from cached pictures of a limited size, so large words would be enlarged into
 * the print file. Here they are drawn from the font; worn ones, which need a picture, get a larger one.
 */
export async function withoutCaches<T>(canvas: Canvas, draw: () => Promise<T>): Promise<T> {
  const { config } = await import("fabric")
  const { perfLimitSizeTotal, maxCacheSideLimit } = config
  const cached = canvas.getObjects().filter((o: FabricObject) => o.objectCaching)
  const redraw = () => canvas.getObjects().forEach((o) => o.set("dirty", true))
  config.configure(LARGEST)
  cached.forEach((o) => o.set("objectCaching", false))
  redraw()
  try {
    return await draw()
  } finally {
    config.configure({ perfLimitSizeTotal, maxCacheSideLimit })
    cached.forEach((o) => o.set("objectCaching", true))
    redraw()
  }
}
