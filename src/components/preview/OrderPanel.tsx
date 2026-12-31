"use client"

import { Minus, Plus } from "lucide-react"
import { colorProblem, isSizeAvailable, type GarmentContext } from "@/lib/print/garment"
import type { SideExport } from "@/lib/design/save"
import { SIDE_LABEL, SIDES } from "@/lib/design/preview-views"
import { isLowContrast } from "@/lib/print/contrast"
import { useDesignStore } from "@/lib/store/design.store"
import { cn } from "@/lib/utils"
import { ColorChoices } from "./ColorChoices"

const cm = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 })

/** The first thing about the design that would disappoint on the finished shirt */
function problem(sides: SideExport[], garment: GarmentContext): string | null {
  if (sides.some((s) => s.outOfBounds > 0)) return "Có phần nằm ngoài vùng in, sẽ bị cắt"
  if (sides.some((s) => s.textColors.some((fill) => isLowContrast(fill, garment.color.hex)))) {
    return `Chữ chìm vào áo ${garment.color.name.toLowerCase()}`
  }
  if (sides.some((s) => s.lostOnBand)) return "Có chữ chìm vào dải nền"
  if (sides.some((s) => s.lowDpiImages > 0)) return "Có ảnh in ra sẽ không nét"
  return null
}

const Row = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <section className="mt-7">
    <h2 className="mb-2.5 font-semibold">
      {title} {note && <span className="ml-1.5 font-normal text-ink-2">{note}</span>}
    </h2>
    {children}
  </section>
)

interface Props {
  garment: GarmentContext
  sides: SideExport[]
  onEdit: () => void
}

/** What is being ordered: colour, size, how many, and how big the print comes out */
export function OrderPanel({ garment, sides, onEdit }: Props) {
  const { setColor, setSize, setQuantity } = useDesignStore.getState()
  // The cart line keeps its variant while its design is edited, so these are only shown
  const locked = garment.editLineItemId !== null
  const chart = garment.config.size_chart
  const row = chart.find((r) => r.size === garment.size)
  const warning = problem(sides, garment)

  return (
    <div className="px-4 pb-8 pt-6 lg:px-10 lg:pt-10">
      <h1 className="display text-5xl lg:text-7xl">{garment.productTitle ?? "Áo của bạn"}</h1>

      <Row title="Màu áo" note={garment.color.name}>
        {!locked && (
          <ColorChoices
            colors={garment.config.colors}
            selected={garment.color}
            unavailable={(c) => colorProblem(garment, c)}
            onPick={setColor}
            className="-ml-1.5"
          />
        )}
      </Row>

      <Row title="Size" note={locked ? (garment.size ?? undefined) : undefined}>
        {!locked && (
          <div role="group" aria-label="Size áo" className="inked flex bg-white">
            {chart.map(({ size }) => (
              <button
                key={size}
                type="button"
                aria-pressed={size === garment.size}
                disabled={!isSizeAvailable(garment, size)}
                onClick={() => setSize(size)}
                className="h-12 flex-1 border-ink font-semibold transition-colors hover:bg-sun disabled:text-ink-2/40 disabled:line-through disabled:hover:bg-transparent aria-pressed:bg-ink aria-pressed:text-white [&+&]:border-l-[2.5px]"
              >
                {size}
              </button>
            ))}
          </div>
        )}
        <p className="mt-2.5 text-[15px] text-ink-2">
          {row ? `Ngang ngực ${cm(row.chest / 2)} cm, dài ${cm(row.length)} cm khi trải phẳng.` : "Chọn size để xem số đo."}
        </p>
      </Row>

      {!locked && (
        <section className="mt-7 flex items-center justify-between">
          <h2 className="font-semibold">Số lượng</h2>
          <div role="group" aria-label="Số lượng" className="inked flex items-center bg-white">
            <button type="button" aria-label="Bớt một áo" disabled={garment.quantity <= 1} onClick={() => setQuantity(garment.quantity - 1)} className="grid size-12 place-items-center hover:bg-sun disabled:opacity-30 disabled:hover:bg-transparent">
              <Minus className="size-5" aria-hidden />
            </button>
            <output aria-live="polite" className="min-w-9 text-center font-semibold tabular-nums">{garment.quantity}</output>
            <button type="button" aria-label="Thêm một áo" disabled={garment.quantity >= 100} onClick={() => setQuantity(garment.quantity + 1)} className="grid size-12 place-items-center hover:bg-sun disabled:opacity-30">
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
        </section>
      )}

      <Row title="Hình in">
        <dl className="grid gap-2">
          {SIDES.map((side) => {
            const size = sides.find((s) => s.side === side)?.printedCm
            return (
              <div key={side} className="flex justify-between gap-3">
                <dt>{SIDE_LABEL[side]}</dt>
                <dd className={cn("tabular-nums text-ink-2")}>{size ? `${cm(size.width)} × ${cm(size.height)} cm` : "Để trơn"}</dd>
              </div>
            )
          })}
        </dl>
        {warning && (
          <p role="alert" className="mt-3 flex items-center justify-between gap-3 bg-sun px-3 py-2.5 font-semibold">
            {warning}
            <button type="button" onClick={onEdit} className="shrink-0 underline underline-offset-4">Sửa lại</button>
          </p>
        )}
      </Row>

      <p className="mt-7 text-sm text-ink-2">Ảnh minh họa. Áo và hình in thật có thể khác đôi chút về màu và vị trí.</p>
    </div>
  )
}
