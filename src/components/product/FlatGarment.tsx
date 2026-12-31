import type { DesignSide } from "@tshirt-platform/shared"
import { luminance, toLinearRgb } from "@/lib/mockup/color"
import { foldOpacity } from "@/lib/print/folds"
import { getGarmentArt, type ArtLayer, type GarmentArt } from "@/lib/print/garment-art"
import { cn } from "@/lib/utils"

interface Props {
  art: GarmentArt
  hex: string
  /** Lies on the cloth, under the folds */
  children?: React.ReactNode
  className?: string
  style?: React.CSSProperties
}

const url = (src: string) => `url("${src}")`
const LAYER = "absolute inset-0 size-full bg-[length:100%_100%]"

function Folds({ layer, art, opacity }: { layer: ArtLayer; art: GarmentArt; opacity: number }) {
  const { box, src } = layer
  const share = (v: number, of: number) => `${(v / of) * 100}%`
  const place = box && {
    inset: "auto",
    left: share(box.left, art.width),
    top: share(box.top, art.height),
    width: share(box.width, art.width),
    height: share(box.height, art.height),
  }
  return <div className={LAYER} style={{ backgroundImage: url(src), opacity, ...place }} />
}

/** A garment lying flat in any colour, put together by the browser from its layers */
export function FlatGarment({ art, hex, children, className, style }: Props) {
  const opacity = foldOpacity(luminance(toLinearRgb(hex)))
  const mask = { maskImage: url(art.mask), maskSize: "100% 100%", WebkitMaskImage: url(art.mask), WebkitMaskSize: "100% 100%" }
  return (
    <div className={cn("relative", className)} style={{ aspectRatio: `${art.width} / ${art.height}`, ...style }} aria-hidden>
      <div className={LAYER} style={{ backgroundImage: url(art.shadow) }} />
      <div className={cn(LAYER, "transition-colors duration-300")} style={{ backgroundColor: hex, ...mask }} />
      {children}
      <div className="absolute inset-0 overflow-hidden" style={art.spills ? mask : undefined}>
        {art.shade.map((layer) => <Folds key={layer.src} layer={layer} art={art} opacity={opacity.shade} />)}
        {art.light.map((layer) => <Folds key={layer.src} layer={layer} art={art} opacity={opacity.light} />)}
      </div>
      {art.details && <div className={LAYER} style={{ backgroundImage: url(art.details) }} />}
    </div>
  )
}

interface ShirtProps {
  hex: string
  side?: DesignSide
  /** Lies in the middle of the chest, under the folds; 100% is the width of a full print */
  children?: React.ReactNode
  className?: string
}

/** The photographed T-shirt */
export const FlatShirt = ({ hex, side = "front", children, className }: ShirtProps) => (
  <FlatGarment art={getGarmentArt(side)} hex={hex} className={className}>
    {children && <div className="@container absolute left-[31%] top-[20%] w-[39%]">{children}</div>}
  </FlatGarment>
)
