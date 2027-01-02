"use client"

import { Minus, Plus } from "lucide-react"
import { isFlatPanel } from "@tshirt-platform/shared"
import { TierHint } from "@/components/discounts/TierHint"
import type { QuantityOffer } from "@/hooks/useQuantityOffer"
import { colorProblem, isSizeAvailable, sidesOf, sizesOf, type GarmentContext } from "@/lib/print/garment"
import type { SideExport } from "@/lib/design/save"
import { SIDE_LABEL } from "@/lib/design/preview-views"
import { sideProblems } from "@/lib/design/side-problems"
import { orderedCount, orderPrice } from "@/lib/groups/sizes"
import { capital, nounOf } from "@/lib/print/garment-words"
import { normalize } from "@/lib/product/variants"
import { designColors } from "@/lib/product/choice"
import { useDesignStore } from "@/lib/store/design.store"
import { formatVND } from "@/lib/format"
import { maxQuantity } from "@/lib/site/selling"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { ColorChoices } from "./ColorChoices"
import { SizeTable } from "./SizeTable"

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
  /** The list of names, in place of one size or a few */
  names?: React.ReactNode
}

/** What is being ordered: colour, size, how many, and how big the print comes out */
export function OrderPanel({ garment, sides, offer, onEdit, names }: Props) {
  const { setColor, setSize, setQuantity, setCounts } = useDesignStore.getState()
  // The cart line keeps its variant while its design is edited, so these are only shown
  const locked = garment.editLineItemId !== null
  const counts = locked ? null : (garment.counts ?? null)
  const { secondSide = 0, name = 0 } = orderPrice(garment, sides.length, names !== undefined) ?? {}
  const several = garment.variants.length > 0 && sizesOf(garment).length > 1
  const sizes = sizesOf(garment)
  const row = garment.config.size_chart.find((r) => normalize(r.size) === normalize(garment.size ?? ""))
  const [warning] = sideProblems(sides, garment)
  const noun = nounOf(garment.shirtType)
  const [across, down] = row ? [cm(row.chest / 2), cm(row.length)] : ["", ""]
  const measures = !row
    ? !garment.size && t("preview.buy.pickSize")
    : isFlatPanel(garment.shirtType)
      ? t("preview.buy.panelMeasures", { width: across, height: down })
      : t("preview.buy.shirtMeasures", { chest: across, length: down })

  return (
    <div className="px-4 pb-8 pt-6 lg:px-10 lg:pt-10">
      <h1 className="display text-5xl lg:text-7xl">{garment.productTitle ?? t("editor.title", { noun: capital(noun) })}</h1>

      <Row title={t("cloth.of", { noun })} note={garment.color.name}>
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

      {names ?? <Row title={counts ? t("group.sizes.title") : t("preview.buy.size")} note={locked ? (garment.size ?? undefined) : undefined}>
        {counts && <SizeTable garment={garment} counts={counts} onChange={setCounts} />}
        {!locked && !counts && (
          <div role="group" aria-label={t("preview.buy.sizeOf", { noun })} className="inked flex flex-wrap bg-white">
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
          {counts ? t("group.sizes.total", { count: orderedCount(garment), noun }) : measures}
        </p>
        {!locked && several && (
          <button
            type="button"
            onClick={() => setCounts(counts ? null : garment.size ? { [garment.size]: garment.quantity } : {})}
            className="mt-1 h-11 font-semibold underline underline-offset-4"
          >
            {counts ? t("group.sizes.stop") : t("group.sizes.start")}
          </button>
        )}
      </Row>}

      {!locked && !counts && !names && (
        <section className="mt-7 flex items-center justify-between">
          <h2 className="font-semibold">{t("preview.buy.quantity")}</h2>
          <div role="group" aria-label={t("preview.buy.quantity")} className="inked flex items-center bg-white">
            <button type="button" aria-label={t("preview.buy.fewer", { noun })} disabled={garment.quantity <= 1} onClick={() => setQuantity(garment.quantity - 1)} className="grid size-12 place-items-center hover:bg-sun disabled:opacity-30 disabled:hover:bg-transparent">
              <Minus className="size-5" aria-hidden />
            </button>
            <output aria-live="polite" className="min-w-9 text-center font-semibold tabular-nums">{garment.quantity}</output>
            <button type="button" aria-label={t("preview.buy.more", { noun })} disabled={garment.quantity >= maxQuantity()} onClick={() => setQuantity(garment.quantity + 1)} className="grid size-12 place-items-center hover:bg-sun disabled:opacity-30">
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
        </section>
      )}
      {!locked && <TierHint tiers={offer.tiers} count={offer.count} inCart={offer.inCart} piece={offer.piece} className="mt-3" />}

      <Row title={t("preview.buy.print")}>
        <dl className="grid gap-2">
          {sidesOf(garment).map((side) => {
            const size = sides.find((s) => s.side === side)?.printedCm
            return (
              <div key={side} className="flex justify-between gap-3">
                <dt>{SIDE_LABEL[side]}</dt>
                <dd className={cn("tabular-nums text-ink-2")}>{size ? `${cm(size.width)} × ${cm(size.height)} cm` : t("preview.buy.plain")}</dd>
              </div>
            )
          })}
        </dl>
        {!locked && secondSide > 0 && <p className="mt-2 text-[15px] text-ink-2">{t("group.secondSide", { price: formatVND(secondSide) })}</p>}
        {name > 0 && <p className="mt-2 text-[15px] text-ink-2">{t("names.fee", { price: formatVND(name) })}</p>}
        {warning && (
          <p role="alert" className="mt-3 flex items-center justify-between gap-3 bg-sun px-3 py-2.5 font-semibold">
            {warning}
            <button type="button" onClick={onEdit} className="shrink-0 underline underline-offset-4">{t("preview.buy.fix")}</button>
          </p>
        )}
      </Row>

      <p className="mt-7 text-sm text-ink-2">{t("preview.buy.note", { noun: capital(noun) })}</p>
    </div>
  )
}
