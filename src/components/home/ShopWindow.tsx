import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { ProductGrid } from "@/components/product/ProductGrid"
import { mixed } from "@/lib/product/catalog"
import { HEADING, headingSize } from "@/lib/site/fit-text"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import type { CatalogPart } from "./TemplatesOn"

const SHOWN = 4

/** A few of the products, each of another kind, and the way to all of them */
export async function ShopWindow({ title, note, anchor, coming }: CatalogPart) {
  const catalog = await coming
  const items = mixed(catalog, SHOWN)
  if (items.length === 0) return null
  return (
    <section id={anchor} aria-labelledby="products" className="-mt-[2.5px] border-y-[2.5px] border-ink bg-background px-4 py-16 lg:px-8 lg:py-28">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="min-w-0">
          <h2 id="products" className={cn("display wrap-anywhere", headingSize(title, HEADING))}>{title}</h2>
          {note && <p className="mt-3 max-w-[60ch] text-lg whitespace-pre-line wrap-anywhere">{note}</p>}
        </div>
        <Link href="/products" className="inked flex h-14 items-center gap-3 bg-white px-5 text-lg font-semibold hover:bg-sun max-sm:w-full max-sm:justify-between lg:mb-4">
          {catalog.length > items.length ? t("home.products.allCount", { count: catalog.length }) : t("home.products.all")} <ArrowRight className="size-5" aria-hidden />
        </Link>
      </div>
      <ProductGrid items={items} heading="h3" className="mt-8 md:grid-cols-4 lg:mt-14" />
    </section>
  )
}
