import type { DesignSide } from "@tshirt-platform/shared"
import type { MockupRenderer } from "./renderer"
import type { Mockup } from "./types"
import { cropTo, restingCamera } from "./view"

/** 4:5, close enough that the design reads at cart size */
const CARD = { width: 960, height: 1200, zoom: 1.2 }

/** A JPEG of the design on a photo: all of it, or a card for the cart. Null when it cannot be drawn */
export async function drawPhoto(
  renderer: MockupRenderer,
  mockup: Mockup,
  side: DesignSide,
  hex: string,
  whole: boolean
): Promise<Blob | null> {
  try {
    await renderer.load(mockup)
  } catch {
    return null
  }
  const out = document.createElement("canvas")
  const size = whole ? { width: mockup.width, height: mockup.height } : CARD
  const view = whole
    ? { x: 0, y: 0, w: 1, h: 1 }
    : cropTo(mockup, CARD.width, CARD.height, { ...restingCamera(mockup), zoom: CARD.zoom })
  if (!renderer.draw(out, { mockup, side, hex, view, ...size })) return null
  return new Promise((resolve) => out.toBlob(resolve, "image/jpeg", 0.9))
}
