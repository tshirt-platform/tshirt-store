import type { DesignSide } from "@tshirt-platform/shared"
import { printRectInArt } from "@/lib/design/flat-preview"
import { formatCm } from "@/lib/design/problems"
import { SIDE_LABEL } from "@/lib/design/preview-views"
import { layoutForGarment, sidesOf, type GarmentContext } from "@/lib/print/garment"

/** Dashes on the picture where this product is printed */
export function PrintFrame({ garment, side }: { garment: GarmentContext; side: DesignSide }) {
  const layout = layoutForGarment(garment, side)
  const { width, height } = layout.art.garment
  const r = printRectInArt(layout)
  const share = (v: number, of: number) => `${(v / of) * 100}%`
  return (
    <div
      className="absolute border-2 border-dashed"
      style={{
        left: share(r.x, width),
        top: share(r.y, height),
        width: share(r.width, width),
        height: share(r.height, height),
        borderColor: garment.color.is_dark ? "rgb(255 255 255 / .6)" : "rgb(10 42 34 / .45)",
      }}
    />
  )
}

/** Where and how large it can be printed, before anyone starts designing */
export function PrintSizes({ garment }: { garment: GarmentContext }) {
  const sizes = sidesOf(garment).map((side) => {
    const { widthMm, heightMm } = layoutForGarment(garment, side).area
    return `${SIDE_LABEL[side].toLowerCase()} ${formatCm(widthMm / 10)} × ${formatCm(heightMm / 10)} cm`
  })
  return <p className="mt-4 text-[15px]">In được ở {sizes.join(" và ")}.</p>
}
