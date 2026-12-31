import type { GarmentColor } from "@tshirt-platform/shared"
import type { ObjectInfo } from "@/lib/canvas/objects"
import { inkOn } from "@/lib/print/contrast"

export interface Problem {
  kind: "outside" | "fades" | "soft"
  ids: number[]
  message: string
  /** Words on the button that repairs it */
  repair: string
}

export const formatCm = (v: number): string => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 })

export const isSoft = (o: ObjectInfo) => o.sharpCm !== null && o.widthCm > o.sharpCm * 1.03

/** The most urgent thing that would go wrong in print; one at a time, each with its repair */
export function firstProblem(objects: ObjectInfo[], color: GarmentColor): Problem | null {
  const seen = objects.filter((o) => !o.hidden)
  const outside = seen.filter((o) => o.outside)
  if (outside.length > 0) {
    return { kind: "outside", ids: outside.map((o) => o.id), message: "Có phần nằm ngoài vùng in", repair: "Đưa vào trong" }
  }
  const onBand = seen.filter((o) => o.text?.fades && o.text.style?.band)
  if (onBand.length > 0) {
    return { kind: "fades", ids: onBand.map((o) => o.id), message: "Chữ chìm vào dải nền", repair: "Đổi màu chữ" }
  }
  const faded = seen.filter((o) => o.text?.fades)
  if (faded.length > 0) {
    const message = `Chữ chìm vào áo ${color.name.toLowerCase()}`
    return { kind: "fades", ids: faded.map((o) => o.id), message, repair: `Đổi sang ${inkOn(color).name}` }
  }
  const soft = seen.find(isSoft)
  if (soft?.sharpCm) {
    const size = formatCm(Math.floor(soft.sharpCm * 10) / 10)
    return { kind: "soft", ids: [soft.id], message: `Ảnh này chỉ in nét đến ${size} cm ngang`, repair: `Thu về ${size} cm` }
  }
  return null
}
