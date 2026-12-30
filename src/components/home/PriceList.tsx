import Link from "next/link"
import { formatVND } from "@/lib/format"
import type { CatalogItem } from "@/lib/product/catalog"

export function PriceList({ catalog }: { catalog: CatalogItem[] }) {
  if (catalog.length === 0) return null
  return (
    <section id="gia" aria-labelledby="prices" className="bg-sun px-4 py-20 lg:px-8 lg:py-32">
      <h2 id="prices" className="display text-6xl lg:text-[9rem]">Giá dự kiến</h2>
      <p className="mt-4 text-lg font-semibold">Gồm áo và hình in. Giá sẽ chốt khi mở bán.</p>
      <ul className="mt-10 lg:mt-16">
        {catalog.map((p) => (
          <li key={p.id} className="border-t-[2.5px] border-ink last:border-b-[2.5px]">
            <Link
              href={`/products/${p.id}`}
              className="display flex flex-wrap items-baseline justify-between gap-x-6 py-5 text-4xl transition-[padding,background-color,color] duration-200 hover:bg-ink hover:px-4 hover:text-white lg:text-7xl"
            >
              {p.title}
              <span className="whitespace-nowrap tabular-nums lg:text-6xl">{formatVND(p.price)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
