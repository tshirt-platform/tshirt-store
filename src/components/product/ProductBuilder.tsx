"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { isFlatPanel, toGarmentMeasurements, type DesignSide } from "@tshirt-platform/shared"
import { ColorChoices } from "@/components/preview/ColorChoices"
import { SIDE_LABEL } from "@/lib/design/preview-views"
import { formatVND } from "@/lib/format"
import { colorProblem, isSizeAvailable, sidesOf, unitPrice, withColor, withSize, type GarmentContext } from "@/lib/print/garment"
import { nounOf } from "@/lib/print/garment-words"
import { cn } from "@/lib/utils"
import { GarmentPicture } from "./GarmentPicture"
import { PrintFrame, PrintSizes } from "./PrintFrames"
import { SizeTable } from "./SizeTable"

interface Props {
  start: GarmentContext
  title: string
  description: string | null
  photos: string[]
}

/** The product in the colour being chosen, and the way into the editor. A size can wait until the end */
export function ProductBuilder({ start, title, description, photos }: Props) {
  const [garment, setGarment] = useState(start)
  const [side, setSide] = useState<DesignSide>(sidesOf(start)[0])
  const [photo, setPhoto] = useState(0)
  const price = unitPrice(garment)
  const query = new URLSearchParams({ color: garment.color.name, ...(garment.size ? { size: garment.size } : {}) })
  const { print } = garment.config
  const measurements = toGarmentMeasurements(garment.config)
  const sides = sidesOf(garment)
  const drawn = photos.length === 0
  const noun = nounOf(garment.shirtType)

  return (
    <div className="lg:grid lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.35fr_1fr]">
      <div className="relative flex items-center justify-center bg-stage max-lg:aspect-square max-lg:border-b-[2.5px] max-lg:border-ink lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:border-r-[2.5px] lg:border-ink">
        <div className={cn("grid size-full place-items-center overflow-clip", drawn && garment.shirtType === "tshirt" && "mx-auto max-w-[min(100%,calc((100svh-9rem)*1.06))]")}>
          <GarmentPicture title={title} garment={measurements} photo={photos[photo] ?? null} hex={garment.color.hex} side={side}>
            {print && <PrintFrame garment={garment} side={side} />}
          </GarmentPicture>
        </div>
        {drawn && sides.length > 1 && (
          <div role="group" aria-label={`Mặt ${noun}`} className="inked absolute bottom-4 left-4 flex bg-white lg:bottom-6 lg:left-8">
            {sides.map((s) => (
              <button key={s} type="button" aria-pressed={side === s} onClick={() => setSide(s)} className="h-12 px-4 font-semibold hover:bg-sun aria-pressed:bg-ink aria-pressed:text-white">
                {SIDE_LABEL[s]}
              </button>
            ))}
          </div>
        )}
        {photos.length > 1 && (
          <div className="absolute bottom-4 left-4 flex gap-2 lg:bottom-6 lg:left-8">
            {photos.map((url, i) => (
              <button key={url} type="button" aria-label={`Ảnh ${i + 1}`} aria-pressed={i === photo} onClick={() => setPhoto(i)} className="inked size-16 bg-white aria-pressed:shadow-[0_5px_0_var(--ink)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-4 py-8 lg:px-12 lg:py-9">
        <h1 className="display text-6xl lg:text-7xl">{title}</h1>
        <p className="mt-3 text-2xl font-semibold tabular-nums">
          {price === null ? "Chưa có giá" : formatVND(price)} <span className="text-base font-normal text-ink-2">giá dự kiến, đã gồm hình in</span>
        </p>
        {description && <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed">{description}</p>}

        {print && <PrintSizes garment={garment} />}

        <h2 className="mt-8 mb-2 font-semibold">
          Màu {noun} <span className="ml-1.5 font-normal text-ink-2">{garment.color.name}</span>
        </h2>
        <ColorChoices
          noun={noun}
          colors={garment.config.colors}
          selected={garment.color}
          unavailable={(c) => colorProblem(garment, c)}
          onPick={(c) => setGarment((g) => withColor(g, c))}
          className="-ml-1.5"
        />

        <h2 className="mt-7 mb-2.5 font-semibold">
          Size {!garment.size && <span className="ml-1.5 font-normal text-ink-2">chọn sau cũng được</span>}
        </h2>
        <SizeTable
          panel={isFlatPanel(garment.shirtType)}
          rows={garment.config.size_chart}
          selected={garment.size}
          available={(size) => isSizeAvailable(garment, size)}
          onPick={(size) => setGarment((g) => withSize(g, size))}
        />

        <Link
          href={`/design/${garment.productId}?${query}`}
          className="mt-7 flex h-16 items-center justify-center gap-3 bg-ink text-xl font-semibold text-white shadow-[7px_7px_0_var(--pink)] transition-[translate,box-shadow] duration-100 active:translate-[4px] active:shadow-[3px_3px_0_var(--pink)] max-lg:mr-2"
        >
          Thiết kế {noun} này <ArrowRight className="size-6" aria-hidden />
        </Link>
      </div>
    </div>
  )
}
