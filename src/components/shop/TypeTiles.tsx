"use client"

import type { GarmentMeasurements, ShirtType } from "@tshirt-platform/shared"
import { GarmentPicture } from "@/components/product/GarmentPicture"
import { useShop } from "@/hooks/useShop"
import { TYPE_LABEL } from "@/lib/print/garment-words"
import { t } from "@/lib/texts"

export interface TypeTile {
  type: ShirtType
  /** A product of this kind to draw it from */
  garment: GarmentMeasurements
}

const CLOTH = "#f4f4f0"

/** The kinds of products as a row of pictures. One at a time, as in a shop with a shelf for each */
export function TypeTiles({ tiles, total }: { tiles: TypeTile[]; total: number }) {
  const { query, ask } = useShop()
  if (tiles.length === 0) return null
  const all = query.types.length === 0
  return (
    <div role="group" aria-label={t("shop.types")} className="flex overflow-x-auto border-b-[2.5px] border-ink bg-white [scrollbar-width:none]">
      <button type="button" aria-pressed={all} onClick={() => ask({ types: [] })} className={TILE}>
        <span className="display grid h-14 place-items-center text-4xl tabular-nums lg:h-18 lg:text-5xl" aria-hidden>{total}</span>
        {t("shop.types.all")}
      </button>
      {tiles.map(({ type, garment }) => {
        const active = query.types.includes(type)
        return (
          <button key={type} type="button" aria-pressed={active} onClick={() => ask({ types: active && query.types.length === 1 ? [] : [type] })} className={TILE}>
            <span className="block h-14 w-16 lg:h-18 lg:w-20">
              <GarmentPicture garment={garment} hex={CLOTH} />
            </span>
            {TYPE_LABEL[type]}
          </button>
        )
      })}
    </div>
  )
}

const TILE =
  "flex min-w-24 shrink-0 flex-1 flex-col items-center justify-end gap-1.5 border-r-[2.5px] border-ink px-3 py-3 text-[15px] font-semibold whitespace-nowrap outline-offset-[-6px] transition-colors last:border-r-0 hover:bg-stage aria-pressed:bg-ink aria-pressed:text-white lg:py-4 lg:text-base"
