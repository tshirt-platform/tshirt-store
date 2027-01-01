import type { DesignSide } from "@tshirt-platform/shared"
import { t } from "@/lib/texts"

export type SavedSides = Partial<Record<DesignSide, string>>

/** Splits a saved design into what this product still prints and what it does not */
export function sortSides(saved: SavedSides, printable: DesignSide[]) {
  const all = (["front", "back"] as const).filter((side) => saved[side])
  const kept = all.filter((side) => printable.includes(side))
  const sides: SavedSides = Object.fromEntries(kept.map((side) => [side, saved[side]]))
  return { sides, dropped: all.filter((side) => !printable.includes(side)), first: kept.at(0) }
}

/** What to tell a customer whose design had a side that is not printed any more. Null when nothing was lost */
export function droppedMessage(dropped: DesignSide[], printable: DesignSide[]): string | null {
  if (dropped.length === 0) return null
  const [front, back] = [t("side.front").toLowerCase(), t("side.back").toLowerCase()]
  const [side, left] = dropped[0] === "back" ? [back, front] : [front, back]
  return printable.length > 0 ? t("open.sideGone.left", { side, left }) : t("open.sideGone", { side })
}
