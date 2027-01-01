"use client"

import { Minus, Plus } from "lucide-react"
import { isFlatPanel } from "@tshirt-platform/shared"
import { TierHint } from "@/components/discounts/TierHint"
import type { QuantityOffer } from "@/hooks/useQuantityOffer"
import { colorProblem, isSizeAvailable, sidesOf, sizesOf, type GarmentContext } from "@/lib/print/garment"
import type { SideExport } from "@/lib/design/save"
import { SIDE_LABEL } from "@/lib/design/preview-views"
import { sideProblems } from "@/lib/design/side-problems"
import { capital, nounOf } from "@/lib/print/garment-words"
import { normalize } from "@/lib/product/variants"
import { designColors } from "@/lib/product/choice"
import { useDesignStore } from "@/lib/store/design.store"
import { cn } from "@/lib/utils"
import { ColorChoices } from "./ColorChoices"

const cm = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 })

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
  offer: QuantityOffer
  onEdit: () => void
}

/** What is being ordered: colour, size, how many, and how big the print comes out */
export function OrderPanel({ garment, sides, offer, onEdit }: Props) {
  const { setColor, setSize, setQuantity } = useDesignStore.getState()
  // The cart line keeps its variant while its design is edited, so these are only shown
  const locked = garment.editLineItemId !== null
  const sizes = sizesOf(garment)
  const row = garment.config.size_chart.find((r) => normalize(r.size) === normalize(garment.size ?? ""))
  const [warning] = sideProblems(sides, garment)
  const noun = nounOf(garment.shirtType)
  const panel = isFlatPanel(garment.shirtType)

  return (
    <div className="px-4 pb-8 pt-6 lg:px-10 lg:pt-10">
      <h1 className="display text-5xl lg:text-7xl">{garment.productTitle ?? `${capital(noun)} của bạn`}</h1>

      <Row title={`Màu ${noun}`} note={garment.color.name}>
        {!locked && (
          <ColorChoices
            noun={noun}
            colors={designColors(garment)}
            selected={garment.color}
            unavailable={(c) => colorProblem(garment, c)}
            onPick={setColor}
            className="-ml-1.5"
          />
        )}
      </Row>

      <Row title="Size" note={locked ? (garment.size ?? undefined) : undefined}>
        {!locked && (
          <div role="group" aria-label={`Size ${noun}`} className="inked flex flex-wrap bg-white">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={size === garment.size}
                disabled={!isSizeAvailable(garment, size)}
                onClick={() => setSize(size)}
                className="min-h-12 min-w-14 flex-1 border-ink px-2 font-semibold transition-colors hover:bg-sun disabled:text-ink-2/40 disabled:line-through disabled:hover:bg-transparent aria-pressed:bg-ink aria-pressed:text-white [&+&]:border-l-[2.5px]"
              >
                {size}
              </button>
            ))}
          </div>
        )}
        <p className="mt-2.5 text-[15px] text-ink-2">
          {row ? panel ? `Ngang ${cm(row.chest / 2)} cm, cao ${cm(row.length)} cm.` : `Ngang ngực ${cm(row.chest / 2)} cm, dài ${cm(row.length)} cm khi trải phẳng.` : garment.size ? "" : "Chọn size để xem số đo."}
        </p>
      </Row>

      {!locked && (
        <section className="mt-7 flex items-center justify-between">
          <h2 className="font-semibold">Số lượng</h2>
          <div role="group" aria-label="Số lượng" className="inked flex items-center bg-white">
            <button type="button" aria-label={`Bớt một ${noun}`} disabled={garment.quantity <= 1} onClick={() => setQuantity(garment.quantity - 1)} className="grid size-12 place-items-center hover:bg-sun disabled:opacity-30 disabled:hover:bg-transparent">
              <Minus className="size-5" aria-hidden />
            </button>
            <output aria-live="polite" className="min-w-9 text-center font-semibold tabular-nums">{garment.quantity}</output>
            <button type="button" aria-label={`Thêm một ${noun}`} disabled={garment.quantity >= 100} onClick={() => setQuantity(garment.quantity + 1)} className="grid size-12 place-items-center hover:bg-sun disabled:opacity-30">
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
        </section>
      )}
      {!locked && <TierHint tiers={offer.tiers} count={offer.count} inCart={offer.inCart} piece={offer.piece} className="mt-3" />}

      <Row title="Hình in">
        <dl className="grid gap-2">
          {sidesOf(garment).map((side) => {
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

      <p className="mt-7 text-sm text-ink-2">Ảnh minh họa. {capital(noun)} và hình in thật có thể khác đôi chút về màu và vị trí.</p>
    </div>
  )
}
