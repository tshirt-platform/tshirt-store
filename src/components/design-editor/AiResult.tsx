"use client"

import type { GarmentColor } from "@tshirt-platform/shared"
import type { DrawnPicture } from "@/lib/store/ai-pictures.store"
import { DrawnImage } from "./DrawnImage"

type Props = {
  phase: "idle" | "drawing" | "done" | "failed"
  /** The customer has to tick a box first */
  ticking: boolean
  pictures: DrawnPicture[]
  /** Pictures to expect while drawing */
  count: number
  /** What is being drawn */
  asked: string
  /** What the pictures were asked with */
  about: string
  message: string | null
  fabric: GarmentColor
  onPick: (picture: DrawnPicture) => void
  /** Looks for pictures that may be there already; null when there is nothing to look for */
  onLook: (() => void) | null
}

const GRID = "grid grid-cols-2 gap-2 max-lg:grid-cols-4"

/** What came of the last request: waiting, pictures on the chosen fabric, or what went wrong */
export function AiResult({ phase, ticking, pictures, count, asked, about, message, fabric, onPick, onLook }: Props) {
  if (phase === "idle") return null
  return (
    <div className="grid gap-2" aria-busy={phase === "drawing"}>
      {ticking && <p role="status" className="bg-sun p-3 text-sm font-semibold">Tick vào ô xác nhận phía trên áo để bắt đầu vẽ.</p>}
      {phase === "drawing" && !ticking && (
        <>
          <div className={GRID} aria-hidden>
            {Array.from({ length: count }, (_, i) => (
              <span key={i} className="aspect-square animate-pulse bg-muted motion-reduce:animate-none" />
            ))}
          </div>
          <p role="status" className="text-sm">
            Đang vẽ “{asked}”. Thường dưới nửa phút, bạn cứ chỉnh áo tiếp, vẽ xong sẽ báo.
          </p>
        </>
      )}
      {phase === "failed" && (
        <div role="alert" className="grid gap-2 bg-muted p-3 text-sm">
          <p>{message}</p>
          {onLook && (
            <button type="button" onClick={onLook} className="inked h-11 bg-white px-4 font-semibold hover:bg-sun">
              Xem lại ảnh
            </button>
          )}
        </div>
      )}
      {phase !== "drawing" && pictures.length > 0 && (
        <>
          <p role="status" className="text-sm font-semibold">{phase === "done" ? "Chọn ảnh để đặt lên áo" : "Ảnh vẽ lần trước vẫn dùng được"}</p>
          <div className={GRID}>
            {pictures.map((p, i) => (
              <button
                key={p.url}
                type="button"
                aria-label={`Đặt ảnh ${i + 1} lên áo: ${about}`}
                onClick={() => onPick(p)}
                onContextMenu={(e) => e.preventDefault()}
                className="grid aspect-square place-items-center overflow-hidden p-2 outline-ink transition-[outline] hover:outline-[2.5px] focus-visible:outline-[2.5px]"
                style={{ backgroundColor: fabric.hex }}
              >
                <DrawnImage src={p.url} className="size-full" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
