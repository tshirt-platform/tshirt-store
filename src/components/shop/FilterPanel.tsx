"use client"

import { useState, type ReactNode } from "react"
import { Check } from "lucide-react"
import { useShop } from "@/hooks/useShop"
import { priceRangeText } from "@/lib/format"
import type { Facets } from "@/lib/product/shop"
import { samePrice, toggled } from "@/lib/product/shop-query"
import { normalize } from "@/lib/product/variants"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

const FIRST_COLORS = 12
const sameName = (a: string, b: string) => normalize(a) === normalize(b)

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="border-t-[2.5px] border-ink py-5 first:border-t-0 first:pt-0">
    <legend className="float-left mb-3 w-full text-lg font-semibold">{title}</legend>
    <div className="clear-both">{children}</div>
  </fieldset>
)

/** Colour, size and price. What would leave nothing is dimmed, but what is chosen can always be taken off */
export function FilterPanel({ facets }: { facets: Facets }) {
  const { query, ask } = useShop()
  const [allColors, setAllColors] = useState(false)
  const { colors, sizes, prices } = facets
  const chosen = (name: string) => query.colors.some((c) => sameName(c, name))
  const shownColors = allColors ? colors : colors.filter((c, i) => i < FIRST_COLORS || chosen(c.value))

  return (
    <div>
      {colors.length > 0 && (
        <Group title={t("filter.color")}>
          <div className="-mx-1.5 grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-y-1">
            {shownColors.map(({ value, hex, count }) => {
              const active = chosen(value)
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  disabled={count === 0 && !active}
                  onClick={() => ask({ colors: toggled(query.colors, value, sameName) })}
                  className="group flex flex-col items-center gap-1 px-0.5 py-1.5 text-center text-[13px] leading-tight disabled:opacity-35 aria-pressed:font-semibold"
                >
                  <span
                    className={cn("inked block size-9 rounded-full transition-shadow", active ? "shadow-[inset_0_0_0_3px_#fff,0_0_0_2.5px_#fff,0_0_0_5px_var(--ink)]" : "group-hover:shadow-[inset_0_0_0_3px_#fff]")}
                    style={{ backgroundColor: hex }}
                  />
                  {value}
                </button>
              )
            })}
          </div>
          {colors.length > FIRST_COLORS && (
            <button type="button" aria-expanded={allColors} onClick={() => setAllColors(!allColors)} className="mt-1 h-11 font-semibold underline underline-offset-4">
              {allColors ? t("filter.fewerColors") : t("filter.moreColors", { count: colors.length })}
            </button>
          )}
        </Group>
      )}

      {sizes.length > 0 && (
        <Group title={t("filter.size")}>
          <div className="flex flex-wrap gap-2">
            {sizes.map(({ value, count }) => {
              const active = query.sizes.some((s) => sameName(s, value))
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  disabled={count === 0 && !active}
                  onClick={() => ask({ sizes: toggled(query.sizes, value, sameName) })}
                  className="inked h-11 min-w-12 bg-white px-3 font-semibold transition-colors hover:bg-sun disabled:opacity-35 disabled:hover:bg-white aria-pressed:bg-ink aria-pressed:text-white"
                >
                  {value}
                </button>
              )
            })}
          </div>
        </Group>
      )}

      {prices.length > 0 && (
        <Group title={t("filter.price")}>
          <ul>
            {prices.map(({ value, count }) => {
              const active = query.prices.some((p) => samePrice(p, value))
              return (
                <li key={value.from}>
                  <label className={cn("flex h-11 cursor-pointer items-center gap-2.5 tabular-nums", count === 0 && !active && "cursor-default opacity-45")}>
                    <input
                      type="checkbox"
                      checked={active}
                      disabled={count === 0 && !active}
                      onChange={() => ask({ prices: toggled(query.prices, value, samePrice) })}
                      className="peer sr-only"
                    />
                    <span className="inked grid size-6 shrink-0 place-items-center bg-white peer-checked:bg-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-select">
                      {active && <Check className="size-4 text-white" strokeWidth={3.5} aria-hidden />}
                    </span>
                    <span className="text-[15px] whitespace-nowrap peer-checked:font-semibold">{priceRangeText(value)}</span>
                    <span className="ml-auto text-sm text-ink-2" aria-label={t("shop.count", { count })}>{count}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        </Group>
      )}
    </div>
  )
}
