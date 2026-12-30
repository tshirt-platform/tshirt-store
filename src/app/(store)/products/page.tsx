import type { Metadata } from "next"
import { ProductCard } from "@/components/product/ProductCard"
import { ProductFilter } from "@/components/product/ProductFilter"
import { getCatalog } from "@/lib/product/catalog"

const description = "Chọn áo thun, polo hoặc hoodie rồi tự thiết kế hình in trên đó."

export const metadata: Metadata = {
  title: "Chọn áo",
  description,
  alternates: { canonical: "/products" },
  openGraph: { title: "Chọn áo | TShirt Studio", description },
}

/** A different fabric on each, so the window shows what there is to choose from */
const WINDOW_COLORS = ["Đỏ", "Trắng", "Xanh lá", "Vàng", "Navy"]

export default async function ProductsPage(props: { searchParams: Promise<{ type?: string }> }) {
  const { type = "" } = await props.searchParams
  const catalog = await getCatalog(type)
  return (
    <div className="px-4 py-10 lg:px-8 lg:py-14">
      <h1 className="display text-7xl lg:text-[9rem]">Chọn áo</h1>
      <div className="mt-6 lg:mt-10">
        <ProductFilter active={type} />
      </div>
      {catalog.length === 0 ? (
        <p className="py-24 text-lg">Loại áo này chưa có. Xem thử loại khác nhé.</p>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:mt-8 lg:grid-cols-3">
          {catalog.map((product, i) => (
            <ProductCard key={product.id} product={product} startColor={WINDOW_COLORS[i % WINDOW_COLORS.length]} />
          ))}
        </ul>
      )}
    </div>
  )
}
