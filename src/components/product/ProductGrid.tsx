import { cardOf, type CatalogItem } from "@/lib/product/catalog"
import { normalize } from "@/lib/product/variants"
import { cn } from "@/lib/utils"
import { ProductCard } from "./ProductCard"

/** A different fabric on each, so the window shows what there is to choose from */
const WINDOW_COLORS = ["Đỏ", "Trắng", "Xanh lá", "Vàng", "Navy"]

interface Props {
  items: CatalogItem[]
  /** Colours the customer is looking for: everything is shown in the first of them it comes in */
  wanted?: string[]
  heading?: "h2" | "h3"
  className?: string
}

export function ProductGrid({ items, wanted = [], heading, className }: Props) {
  return (
    <ul className={cn("grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3", className)}>
      {items.map((item, i) => {
        const match = wanted.find((w) => item.colors.some((c) => normalize(c.name) === normalize(w)))
        return (
          // Keyed by the wish too: a colour tried on a card gives way to the one asked of the whole shop
          <ProductCard key={`${item.id}-${match ?? ""}`} product={cardOf(item)} color={match ?? WINDOW_COLORS[i % WINDOW_COLORS.length]} wanted={match !== undefined} heading={heading} />
        )
      })}
    </ul>
  )
}
