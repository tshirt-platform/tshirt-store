import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { ProductGrid } from "@/components/product/ProductGrid"
import { mixed, type CatalogItem } from "@/lib/product/catalog"

const SHOWN = 4

/** A few of the products, each of another kind, and the way to all of them */
export async function ShopWindow({ coming }: { coming: Promise<CatalogItem[]> }) {
  const catalog = await coming
  const items = mixed(catalog, SHOWN)
  if (items.length === 0) return null
  return (
    <section id="san-pham" aria-labelledby="products" className="border-y-[2.5px] border-ink px-4 py-16 lg:px-8 lg:py-28">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <h2 id="products" className="display text-6xl lg:text-[9rem]">In lên món nào?</h2>
        <Link href="/products" className="inked flex h-14 items-center gap-3 bg-white px-5 text-lg font-semibold hover:bg-sun max-sm:w-full max-sm:justify-between lg:mb-4">
          {catalog.length > items.length ? `Xem cả ${catalog.length} sản phẩm` : "Xem trang sản phẩm"} <ArrowRight className="size-5" aria-hidden />
        </Link>
      </div>
      <ProductGrid items={items} heading="h3" className="mt-8 md:grid-cols-4 lg:mt-14" />
    </section>
  )
}
