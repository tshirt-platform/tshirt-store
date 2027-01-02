"use client"

import { Minus, Plus } from "lucide-react"
import { sizeProblem, sizesOf, type GarmentContext } from "@/lib/print/garment"
import { nounOf, sizeText } from "@/lib/print/garment-words"
import { maxQuantity } from "@/lib/site/selling"
import { t } from "@/lib/texts"

interface Props {
  garment: GarmentContext
  counts: Record<string, number>
  onChange: (counts: Record<string, number>) => void
}

const STEP = "grid size-12 shrink-0 place-items-center hover:bg-sun disabled:opacity-30 disabled:hover:bg-transparent"

/** How many of each size, for one design */
export function SizeTable({ garment, counts, onChange }: Props) {
  const noun = nounOf(garment.shirtType)
  const set = (size: string, n: number) => onChange({ ...counts, [size]: Math.min(maxQuantity(), Math.max(0, n)) })
  return (
    <ul className="inked divide-y divide-line bg-white">
      {sizesOf(garment).map((size) => {
        const problem = sizeProblem(garment, size)
        const count = problem ? 0 : (counts[size] ?? 0)
        const name = sizeText(size)
        return (
          <li key={size} className="flex min-h-12 items-center justify-between gap-3 pl-4">
            <span className="font-semibold">{size}</span>
            {problem ? (
              <span className="pr-4 text-[15px] text-ink-2">{problem}</span>
            ) : (
              <span className="flex items-center">
                <button type="button" aria-label={t("group.sizes.fewer", { noun, size: name })} disabled={count === 0} onClick={() => set(size, count - 1)} className={STEP}>
                  <Minus className="size-5" aria-hidden />
                </button>
                <input
                  inputMode="numeric"
                  aria-label={t("group.sizes.count", { noun, size: name })}
                  value={count === 0 ? "" : String(count)}
                  placeholder="0"
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => set(size, Number(e.target.value.replace(/\D/g, "").slice(0, 6)))}
                  className="h-12 w-14 bg-transparent text-center font-semibold tabular-nums placeholder:text-ink-2"
                />
                <button type="button" aria-label={t("group.sizes.more", { noun, size: name })} disabled={count >= maxQuantity()} onClick={() => set(size, count + 1)} className={STEP}>
                  <Plus className="size-5" aria-hidden />
                </button>
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
