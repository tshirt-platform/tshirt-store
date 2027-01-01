import type { DesignSide } from "@tshirt-platform/shared"
import { printRectInArt } from "@/lib/design/flat-preview"
import { formatCm } from "@/lib/design/problems"
import { layoutForGarment, type GarmentContext } from "@/lib/print/garment"
import { cn } from "@/lib/utils"

/** "35 × 50 cm": the largest a print can be on this side */
export function printSizeText(garment: GarmentContext, side: DesignSide): string {
  const { widthMm, heightMm } = layoutForGarment(garment, side).area
  return `${formatCm(widthMm / 10)} × ${formatCm(heightMm / 10)} cm`
}

/** Dashes on the picture where this product is printed, with their size */
export function PrintFrame({ garment, side, named = true }: { garment: GarmentContext; side: DesignSide; named?: boolean }) {
  const layout = layoutForGarment(garment, side)
  const { width, height } = layout.art.garment
  const r = printRectInArt(layout)
  const share = (v: number, of: number) => `${(v / of) * 100}%`
  const dark = garment.color.is_dark
  return (
    <div
      className="absolute border-2 border-dashed"
      style={{
        left: share(r.x, width),
        top: share(r.y, height),
        width: share(r.width, width),
        height: share(r.height, height),
        borderColor: dark ? "rgb(255 255 255 / .75)" : "rgb(10 42 34 / .6)",
      }}
    >
      {named && (
        <span className={cn("absolute top-full left-1/2 mt-1 -translate-x-1/2 px-1.5 text-xs font-semibold whitespace-nowrap tabular-nums lg:text-sm", dark ? "bg-[#fff] text-shade" : "bg-shade text-[#fff]")}>
          {printSizeText(garment, side)}
        </span>
      )}
    </div>
  )
}
