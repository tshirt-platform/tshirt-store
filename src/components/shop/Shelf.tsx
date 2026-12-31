"use client"

import type { ReactNode } from "react"
import { useShop } from "@/hooks/useShop"
import type { Facets } from "@/lib/product/shop"
import { filterCount, withoutFilters } from "@/lib/product/shop-query"
import { FilterPanel } from "./FilterPanel"

/** The filters beside the products, where there is room for them */
export function FilterAside({ facets }: { facets: Facets }) {
  if (facets.colors.length + facets.sizes.length + facets.prices.length === 0) return null
  return (
    <aside aria-label="Bộ lọc" className="hidden w-72 shrink-0 border-r-[2.5px] border-ink bg-white p-8 pr-6 lg:block">
      <FilterPanel facets={facets} />
    </aside>
  )
}

/** The products, faded while others are on their way */
export function Shelf({ children }: { children: ReactNode }) {
  const { pending } = useShop()
  return <div aria-busy={pending} className="transition-opacity duration-200 aria-busy:opacity-45">{children}</div>
}

/** Nothing fits: says so, and leads back to everything */
export function NothingFound() {
  const { query, ask } = useShop()
  return (
    <div className="grid justify-items-start gap-5 bg-stage px-6 py-14 lg:px-12 lg:py-20">
      <p className="display text-5xl lg:text-7xl">Không có món nào khớp</p>
      <p className="max-w-[46ch] text-[17px]">
        {query.q ? `Chưa thấy gì hợp với “${query.q}”. Thử từ ngắn hơn, hoặc bỏ bớt điều kiện lọc.` : "Bỏ bớt một điều kiện ở trên, hoặc xem lại từ đầu."}
      </p>
      {filterCount(query) > 0 && (
        <button type="button" onClick={() => ask(withoutFilters(query))} className="h-14 bg-ink px-7 text-lg font-semibold text-white shadow-[6px_6px_0_var(--pink)]">
          Xem tất cả sản phẩm
        </button>
      )}
    </div>
  )
}
