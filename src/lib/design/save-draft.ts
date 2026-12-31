import type { DesignSide } from "@tshirt-platform/shared"
import type { Snapshot } from "@/lib/store/design-history"
import { useDesignStore } from "@/lib/store/design.store"
import { collectSides, warnAboutProblems } from "./collect"
import { readDraft, saveDraft } from "./draft"
import { newDesignId, uploadDesignFile, uploadDesignScene } from "./upload"

export type SaveOutcome =
  /** `step` is what was saved, for telling whether anything changed since */
  | { kind: "saved"; step: Snapshot | null }
  /** The browser would not remember it, so it is lost when the page is left */
  | { kind: "unremembered" }
  | { kind: "empty" }
  /** The customer kept the design saved before */
  | { kind: "kept" }
  /** Another design was saved while this one was on its way, and nobody is here to ask about it */
  | { kind: "overtaken" }
  | { kind: "busy" }

/** Asks whether the design saved at that time may go. Null when the editor that would ask is gone */
type Ask = (savedAt: number) => Promise<boolean> | null

/**
 * Saves the design on the canvas as the draft of its product. That takes seconds, in which the customer may
 * start another design or leave: all it needs is read at the start, and what it finds at the end is checked anew.
 */
export async function saveCurrentDraft(ask: Ask): Promise<SaveOutcome> {
  const productId = useDesignStore.getState().garment?.productId
  if (!productId) return { kind: "busy" }

  /** The stored draft this save may take the place of: its own earlier self, or one the customer gave up */
  let mayGo = useDesignStore.getState().draftId
  const cleared = async (): Promise<"yes" | "no" | "gone"> => {
    for (;;) {
      const stored = readDraft(productId)
      if (!stored || stored.designId === mayGo) return "yes"
      const answer = ask(stored.savedAt)
      if (!answer) return "gone"
      if (!(await answer)) return "no"
      mayGo = stored.designId
    }
  }
  if ((await cleared()) !== "yes") return { kind: "kept" }

  if (useDesignStore.getState().garment?.productId !== productId) return { kind: "busy" }
  let color: string | undefined
  let step: Snapshot | null = null
  let designNo = -1
  const sides = await collectSides(undefined, (design) => {
    color = design.garment?.color.name
    step = design.history[design.historyIndex] ?? null
    designNo = design.designNo
  })
  if (!sides) return { kind: "busy" }
  if (sides.length === 0) return { kind: "empty" }
  warnAboutProblems(sides)

  const designId = newDesignId()
  const stored = await Promise.all(
    sides.map(async (side) => {
      const ref = { designId, side: side.side as DesignSide }
      const [, jsonUrl] = await Promise.all([uploadDesignFile(side.png, { ...ref, kind: "png" }), uploadDesignScene(side.json, ref)])
      return { side: side.side, jsonUrl }
    })
  )
  const still = await cleared()
  if (still !== "yes") return { kind: still === "no" ? "kept" : "overtaken" }
  if (!saveDraft(productId, { designId, sides: stored, savedAt: Date.now(), color })) return { kind: "unremembered" }
  // Only the design that was saved is that draft, not one begun since
  if (useDesignStore.getState().designNo === designNo) useDesignStore.setState({ draftId: designId })
  return { kind: "saved", step }
}
