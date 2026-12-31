import { showpiece, type CatalogItem } from "@/lib/product/catalog"
import { TemplateRope } from "./TemplateRope"

/** What the top of the page needs to know of the shirt it prints on; the rest would only make the page heavier */
export function heroShirt(catalog: CatalogItem[]): HeroProduct | null {
  const shirt = showpiece(catalog)
  return shirt && { id: shirt.id, colors: shirt.colors, garment: shirt.garment, mockups: shirt.mockups }
}

export type HeroProduct = Pick<CatalogItem, "id" | "colors" | "garment" | "mockups">

/** The templates, opening on the shop's own shirt once it is known */
export async function TemplatesOn({ coming }: { coming: Promise<CatalogItem[]> }) {
  return <TemplateRope productId={showpiece(await coming)?.id ?? null} />
}
