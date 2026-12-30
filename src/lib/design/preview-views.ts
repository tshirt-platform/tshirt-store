import { mockupsForColor, type DesignSide, type ShirtType } from "@tshirt-platform/shared"
import type { Mockup, MockupsBySide } from "@/lib/mockup/types"

/** One way of looking at the shirt: on a person, as a flat drawing, or as a model that turns */
export type PreviewView =
  | { kind: "photo"; key: string; label: string; side: DesignSide; mockup: Mockup }
  | { kind: "flat"; key: string; label: string; side: DesignSide }
  | { kind: "turn"; key: "turn"; label: string }

export const SIDES: DesignSide[] = ["front", "back"]
export const SIDE_LABEL: Record<DesignSide, string> = { front: "Mặt trước", back: "Mặt sau" }

/** What can be shown in this fabric colour. A product without photos gets flat drawings */
export function viewsFor(mockups: MockupsBySide, hex: string, shirtType: ShirtType): PreviewView[] {
  const views: PreviewView[] = SIDES.flatMap((side): PreviewView[] => {
    const photos = mockupsForColor(mockups[side], hex)
    if (photos.length === 0) return [{ kind: "flat", key: `flat-${side}`, label: SIDE_LABEL[side], side }]
    return photos.map((mockup) => ({ kind: "photo", key: mockup.id, label: mockup.name, side, mockup }))
  })
  // The model is a T-shirt; a polo or a hoodie would be shown as something it is not
  return shirtType === "tshirt" ? [...views, { kind: "turn", key: "turn", label: "Xoay 3D" }] : views
}

/** The view to go to when the current one is not offered in the new colour: the same side */
export function closestView(views: PreviewView[], current: PreviewView | null, side: DesignSide): PreviewView {
  const same = views.find((v) => v.key === current?.key)
  if (same) return same
  const wanted = current && current.kind !== "turn" ? current.side : side
  return views.find((v) => v.kind !== "turn" && v.side === wanted) ?? views[0]
}
