import type { DesignSide } from "@tshirt-platform/shared"
import { luminance, toLinearRgb } from "@/lib/mockup/color"
import { getGarmentArt } from "@/lib/print/garment-art"
import { cn } from "@/lib/utils"

interface Props {
  hex: string
  side?: DesignSide
  /** Lies in the middle of the chest, under the folds; 100% is the width of a full print */
  children?: React.ReactNode
  className?: string
}

/** The photographed shirt in any colour, put together by the browser from its four layers */
export function FlatShirt({ hex, side = "front", children, className }: Props) {
  const { src } = getGarmentArt(side)
  const light = luminance(toLinearRgb(hex))
  const mask = `url(${src}-mask.webp)`
  const layer = "absolute inset-0 size-full bg-cover"
  return (
    <div className={cn("relative aspect-[1400/1320]", className)} aria-hidden>
      <div className={layer} style={{ backgroundImage: `url(${src}-shadow.webp)` }} />
      <div
        className={cn(layer, "transition-colors duration-300")}
        style={{ backgroundColor: hex, maskImage: mask, maskSize: "100% 100%", WebkitMaskImage: mask, WebkitMaskSize: "100% 100%" }}
      />
      {children && <div className="@container absolute left-[31%] top-[20%] w-[39%]">{children}</div>}
      <div className={layer} style={{ backgroundImage: `url(${src}-shade.webp)`, opacity: light > 0.7 ? 0.42 : light > 0.3 ? 0.85 : 1 }} />
      <div className={layer} style={{ backgroundImage: `url(${src}-light.webp)`, opacity: 0.05 + 0.24 * (1 - Math.min(1, light * 2)) ** 2 }} />
    </div>
  )
}
