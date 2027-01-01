import { showpiece, type CatalogItem } from "@/lib/product/catalog"
import { designSettings } from "@/lib/site/design"
import { ropeOf } from "@/lib/templates/rope"
import { TemplateRope } from "./TemplateRope"

/** What the top of the page needs to know of the shirt it prints on; the rest would only make the page heavier */
export function heroShirt(catalog: CatalogItem[]): HeroProduct | null {
  const shirt = showpiece(catalog, designSettings().productId)
  return shirt && { id: shirt.id, colors: shirt.colors, garment: shirt.garment, mockups: shirt.mockups }
}

export type HeroProduct = Pick<CatalogItem, "id" | "colors" | "garment" | "mockups">

/** What a part of the home page that waits for the products is given */
export interface CatalogPart {
  title: string
  note: string
  anchor: string
  coming: Promise<CatalogItem[]>
}

/** The templates on the home page, on the shop's own shirt once that is known */
export async function TemplatesOn({ coming, ...words }: CatalogPart) {
  const { shirt, templates } = await ropeOf(coming)
  return <TemplateRope templates={templates} product={shirt} {...words} />
}
