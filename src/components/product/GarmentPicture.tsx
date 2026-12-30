import type { DesignSide, ShirtType } from "@tshirt-platform/shared"
import { inkOn } from "@/lib/print/contrast"
import { FlatShirt } from "./FlatShirt"

interface Props {
  title: string
  shirtType: ShirtType
  photo: string | null
  color: { hex: string; is_dark: boolean }
  side?: DesignSide
}

/** Its own photo, else the shirt in this colour. A polo or hoodie without a photo is not shown as a T-shirt */
export function GarmentPicture({ title, shirtType, photo, color, side }: Props) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt={title} className="size-full object-cover" />
  }
  if (shirtType === "tshirt") return <FlatShirt hex={color.hex} side={side} className="w-full" />
  return (
    <div className="grid size-full place-content-center gap-1 text-center transition-colors duration-300" style={{ backgroundColor: color.hex, color: inkOn(color).hex }}>
      <span className="display text-7xl">{title}</span>
      <span className="font-semibold">Chưa có ảnh</span>
    </div>
  )
}
