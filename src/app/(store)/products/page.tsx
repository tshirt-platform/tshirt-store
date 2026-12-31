import type { Metadata } from "next"
import { ProductCard } from "@/components/product/ProductCard"
import { ProductFilter } from "@/components/product/ProductFilter"
import { listed, nounsOf, TYPE_LABEL } from "@/lib/print/garment-words"
import { getCatalog, typesIn } from "@/lib/product/catalog"

/** "Chọn áo", and "Chọn áo, túi" once there are bags */
const headingFor = (types: ReturnType<typeof typesIn>) => `Chọn ${types.length > 0 ? listed(nounsOf(types), ", ") : "áo"}`

export async function generateMetadata(): Promise<Metadata> {
  const types = typesIn(await getCatalog().catch(() => []))
  const title = headingFor(types)
  const kinds = types.filter((t) => t !== "other").map((t) => TYPE_LABEL[t].toLowerCase())
  const description = `Chọn ${kinds.length > 0 ? listed(kinds, " hoặc ") : "một sản phẩm"} rồi tự thiết kế hình in trên đó.`
  return {
    title,
    description,
    alternates: { canonical: "/products" },
    openGraph: { title: `${title} | TShirt Studio`, description },
  }
}

/** A different fabric on each, so the window shows what there is to choose from */
const WINDOW_COLORS = ["Đỏ", "Trắng", "Xanh lá", "Vàng", "Navy"]

export default async function ProductsPage(props: { searchParams: Promise<{ type?: string }> }) {
  const { type = "" } = await props.searchParams
  const catalog = await getCatalog()
  const types = typesIn(catalog)
  const shown = type ? catalog.filter((p) => p.garment.shirtType === type) : catalog
  return (
    <div className="px-4 py-10 lg:px-8 lg:py-14">
      <h1 className="display text-7xl lg:text-[9rem]">{headingFor(types)}</h1>
      <div className="mt-6 lg:mt-10">
        <ProductFilter types={types} active={type} />
      </div>
      {shown.length === 0 ? (
        <p className="py-24 text-lg">Loại này chưa có. Xem thử loại khác nhé.</p>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:mt-8 lg:grid-cols-3">
          {shown.map((product, i) => (
            <ProductCard key={product.id} product={product} startColor={WINDOW_COLORS[i % WINDOW_COLORS.length]} />
          ))}
        </ul>
      )}
    </div>
  )
}
