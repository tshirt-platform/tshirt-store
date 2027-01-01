import type { ShirtType } from "@tshirt-platform/shared"
import { recentCatalog, relatedTo } from "@/lib/product/catalog"
import { t } from "@/lib/texts"
import { ProductGrid } from "./ProductGrid"

const SHOWN = 4

/** What else there is. The product's page neither waits for it nor fails with it */
export async function RelatedProducts({ id, type }: { id: string; type: ShirtType }) {
  const items = relatedTo(id, type, await recentCatalog().catch(() => []), SHOWN)
  if (items.length === 0) return null
  return (
    <section aria-labelledby="related" className="border-ink px-4 pt-12 pb-14 max-lg:border-t-[2.5px] lg:px-8 lg:py-20">
      <h2 id="related" className="display text-5xl lg:text-7xl">{t("product.related")}</h2>
      <ProductGrid items={items} heading="h3" className="mt-7 md:grid-cols-4 lg:mt-10" />
    </section>
  )
}
