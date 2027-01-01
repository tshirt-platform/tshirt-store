import { isFlatPanel, mockupsForColor, type DesignSide, type ShirtType } from "@tshirt-platform/shared"
import type { Mockup, MockupsBySide } from "@/lib/mockup/types"
import { lazyTexts, t } from "@/lib/texts"

/** One way of looking at the product: on a person, lying flat, or as a model that turns */
export type PreviewView =
  | { kind: "photo"; key: string; label: string; side: DesignSide; mockup: Mockup }
  | { kind: "flat"; key: string; label: string; side: DesignSide }
  | { kind: "turn"; key: "turn"; label: string }

export const SIDE_LABEL: Record<DesignSide, string> = lazyTexts({ front: "side.front", back: "side.back" })

/** What can be shown in this cloth colour, of the sides that are printed. Without photos there are flat pictures */
export function viewsFor(mockups: MockupsBySide, hex: string, shirtType: ShirtType, sides: DesignSide[]): PreviewView[] {
  const views: PreviewView[] = sides.flatMap((side): PreviewView[] => {
    // The photos are of people in shirts; nobody wears a bag
    const photos = isFlatPanel(shirtType) ? [] : mockupsForColor(mockups[side], hex)
    if (photos.length === 0) return [{ kind: "flat", key: `flat-${side}`, label: SIDE_LABEL[side], side }]
    return photos.map((mockup) => ({ kind: "photo", key: mockup.id, label: mockup.name, side, mockup }))
  })
  // The model is a T-shirt; a polo or a hoodie would be shown as something it is not
  return shirtType === "tshirt" ? [...views, { kind: "turn", key: "turn", label: t("preview.turn") }] : views
}

/** The view to go to when the current one is not offered in the new colour: the same side */
export function closestView(views: PreviewView[], current: PreviewView | null, side: DesignSide): PreviewView {
  const same = views.find((v) => v.key === current?.key)
  if (same) return same
  const wanted = current && current.kind !== "turn" ? current.side : side
  return views.find((v) => v.kind !== "turn" && v.side === wanted) ?? views[0]
}
