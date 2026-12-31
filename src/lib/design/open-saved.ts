import type { DesignSide } from "@tshirt-platform/shared"
import { until } from "@/lib/abort"
import { SceneBroken } from "@/lib/canvas/scene-broken"
import type { SavedSides } from "./saved-sides"
import { fetchDesignScene } from "./upload"

export interface StoredSide {
  side: DesignSide
  jsonUrl: string
}

/** A scene the editor can read at all; what is in it is only known once it is drawn */
export function checkScene(json: string): string {
  try {
    const scene: unknown = JSON.parse(json)
    if (typeof scene === "object" && scene !== null && "objects" in scene && Array.isArray(scene.objects)) return json
  } catch {
    // told below
  }
  throw new SceneBroken()
}

/**
 * Fetches a saved design and everything drawing it needs, before anything on the canvas changes.
 * Lettering set in a stand-in font would be printed in it, so here a font that does not come is a failure.
 */
export async function fetchSavedDesign(stored: StoredSide[], signal: AbortSignal): Promise<SavedSides> {
  const work = async () => {
    const entries = await Promise.all(stored.map(async (s) => [s.side, checkScene(await fetchDesignScene(s.jsonUrl))] as const))
    const { prepareScene } = await import("@/lib/canvas/scene")
    await Promise.all(entries.map(([, json]) => prepareScene(json)))
    return Object.fromEntries(entries) as SavedSides
  }
  return until(work(), signal)
}
