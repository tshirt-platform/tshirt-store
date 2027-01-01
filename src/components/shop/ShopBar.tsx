"use client"

import { useState } from "react"
import { ChevronDown, SlidersHorizontal, X } from "lucide-react"
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import { useShop } from "@/hooks/useShop"
import { priceRangeText } from "@/lib/format"
import { saysSize, TYPE_LABEL } from "@/lib/print/garment-words"
import type { Facets } from "@/lib/product/shop"
import { filterCount, SORTS, withoutFilters, type ShopQuery, type Sort } from "@/lib/product/shop-query"
import { t } from "@/lib/texts"
import { FilterPanel } from "./FilterPanel"

/** Each thing that was asked for, and the query without it */
function chipsOf(query: ShopQuery): { key: string; label: string; without: Partial<ShopQuery> }[] {
  const { q, types, colors, sizes, prices } = query
  return [
    ...(q ? [{ key: "q", label: `“${q}”`, without: { q: "" } }] : []),
    ...types.map((type) => ({ key: type, label: TYPE_LABEL[type], without: { types: types.filter((v) => v !== type) } })),
    ...colors.map((c) => ({ key: `c-${c}`, label: t("filter.chosen.color", { color: c }), without: { colors: colors.filter((v) => v !== c) } })),
    ...sizes.map((s) => ({ key: `s-${s}`, label: saysSize(s) ? s : t("filter.chosen.size", { size: s }), without: { sizes: sizes.filter((v) => v !== s) } })),
    ...prices.map((p) => ({ key: `p-${p.from}-${p.to}`, label: priceRangeText(p), without: { prices: prices.filter((v) => v !== p) } })),
  ]
}

function FilterDrawer({ facets, total }: { facets: Facets; total: number }) {
  const { query, pending } = useShop()
  const [open, setOpen] = useState(false)
  const count = query.colors.length + query.sizes.length + query.prices.length
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger className="inked flex h-12 flex-[0.7] items-center justify-center gap-2 bg-white font-semibold hover:bg-sun lg:hidden">
        <SlidersHorizontal className="size-5" aria-hidden /> {count > 0 ? t("filter.count", { count }) : t("filter.title")}
      </DrawerTrigger>
      <DrawerContent className="text-base data-[vaul-drawer-direction=bottom]:max-h-[88dvh] data-[vaul-drawer-direction=bottom]:rounded-none data-[vaul-drawer-direction=bottom]:border-t-[2.5px] data-[vaul-drawer-direction=bottom]:border-ink">
        <div className="flex items-center justify-between px-4 pt-2">
          <DrawerTitle className="display text-4xl">{t("filter.title")}</DrawerTitle>
          <DrawerDescription className="sr-only">{t("filter.advice")}</DrawerDescription>
          <DrawerClose aria-label={t("dialog.close")} className="grid size-11 place-items-center hover:bg-sun"><X className="size-6" aria-hidden /></DrawerClose>
        </div>
        <div className="overflow-y-auto px-4 pt-3 pb-4"><FilterPanel facets={facets} /></div>
        <div className="shrink-0 border-t-[2.5px] border-ink p-4">
          <DrawerClose className="h-14 w-full bg-ink text-lg font-semibold text-white">
            {pending ? t("filter.working") : total > 0 ? t("filter.show", { count: total }) : t("filter.showNone")}
          </DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

/** How many there are, in which order, and what they were picked by */
export function ShopBar({ facets, total }: { facets: Facets; total: number }) {
  const { query, pending, ask } = useShop()
  const chips = chipsOf(query)
  const filters = facets.colors.length + facets.sizes.length + facets.prices.length > 0
  return (
    <div className="mb-5 lg:mb-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <p role="status" className="mr-auto text-lg font-semibold tabular-nums max-lg:w-full">{pending ? t("shop.searching") : t("shop.count", { count: total })}</p>
        {filters && <FilterDrawer facets={facets} total={total} />}
        <label className="inked relative flex h-12 items-center bg-white hover:bg-sun max-lg:flex-1">
          <span className="sr-only">{t("shop.sort")}</span>
          <select value={query.sort} onChange={(e) => ask({ sort: e.target.value as Sort })} className="h-full w-full cursor-pointer appearance-none bg-transparent pr-9 pl-3 font-semibold lg:pl-4">
            {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 size-5" aria-hidden />
        </label>
      </div>
      {chips.length > 0 && (
        <ul aria-label={t("filter.chosen")} className="mt-4 flex flex-wrap items-center gap-2">
          {chips.map(({ key, label, without }) => (
            <li key={key}>
              <button type="button" aria-label={t("filter.drop", { name: label })} onClick={() => ask(without)} className="flex min-h-11 items-center gap-2 bg-sun px-3 text-left text-[15px] font-semibold hover:bg-ink hover:text-white">
                {label} <X className="size-4 shrink-0" aria-hidden />
              </button>
            </li>
          ))}
          {filterCount(query) > 1 && (
            <li>
              <button type="button" onClick={() => ask(withoutFilters(query))} className="h-11 px-2 font-semibold underline underline-offset-4">{t("filter.dropAll")}</button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
