import type { DesignSide, GarmentColor } from "@tshirt-platform/shared"

/** The whole design at one moment: both sides, the fabric, and which side was in view */
export interface Snapshot {
  front: string | null
  back: string | null
  side: DesignSide
  color: GarmentColor
}

export interface History {
  history: Snapshot[]
  historyIndex: number
}

const MAX_HISTORY = 40

const same = (a: Snapshot, b: Snapshot) => a.front === b.front && a.back === b.back && a.color.name === b.color.name

/** Adds a step, dropping what had been undone. A step that changes nothing is not one */
export function pushSnapshot({ history, historyIndex }: History, next: Snapshot): History {
  const past = history.slice(0, historyIndex + 1)
  const last = past.at(-1)
  // Looking at the other side is no step, but undo should come back to the side last worked on
  if (last && same(last, next)) return { history, historyIndex }
  const kept = [...past, next].slice(-MAX_HISTORY)
  return { history: kept, historyIndex: kept.length - 1 }
}
