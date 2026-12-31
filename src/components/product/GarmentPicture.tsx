import type { DesignSide, GarmentMeasurements } from "@tshirt-platform/shared"
import { garmentArt } from "@/lib/print/garment-art"
import { FlatGarment } from "./FlatGarment"

interface Props {
  garment: GarmentMeasurements
  hex: string
  side?: DesignSide
  /** Lies on the cloth, under the folds */
  children?: React.ReactNode
}

/** The product lying flat in this colour, as large as the box around it allows */
export function GarmentPicture({ garment, hex, side = "front", children }: Props) {
  const art = garmentArt(garment, side)
  const ratio = art.width / art.height
  return (
    <div className="grid size-full place-items-center" style={{ containerType: "size" }}>
      <FlatGarment art={art} hex={hex} style={{ width: `min(100cqw, ${(100 * ratio).toFixed(2)}cqh)` }}>
        {children}
      </FlatGarment>
    </div>
  )
}
