import Link from "next/link"
import { FlatShirt } from "@/components/product/FlatGarment"
import { TemplateArt } from "@/components/product/TemplateArt"
import type { DesignTemplate } from "@/lib/canvas/templates"
import type { CatalogItem } from "@/lib/product/catalog"
import { DEFAULT_GARMENT_COLORS, findGarmentColor } from "@tshirt-platform/shared"

interface Props {
  templates: DesignTemplate[]
  /** The shirt they open on; null when the shop has none to show */
  product: Pick<CatalogItem, "id" | "colors"> | null
}

/** Ready-made designs, pegged to a line. Each opens in the editor on the shirt it hangs on */
export function TemplateRope({ templates, product }: Props) {
  if (templates.length === 0) return null
  // The colours this shirt is sold in, or the link would open on another one than it shows
  const colors = product?.colors.length ? product.colors : DEFAULT_GARMENT_COLORS
  return (
    <section id="mau" aria-labelledby="templates" className="overflow-clip py-20 lg:py-32">
      <h2 id="templates" className="display px-4 text-6xl lg:px-8 lg:text-[9rem]">Lấy một mẫu có sẵn</h2>
      <ul className="relative mt-10 flex overflow-x-auto px-4 pt-6 pb-4 [scrollbar-width:none] before:sticky before:left-0 before:-mr-[100vw] before:h-1 before:w-screen before:shrink-0 before:bg-ink lg:mt-14 lg:px-8">
        {templates.map((t) => {
          const fabric = findGarmentColor(t.cloth, colors) ?? findGarmentColor("Trắng", colors) ?? colors[0]
          const query = new URLSearchParams({ color: fabric.name, template: t.id })
          return (
            <li key={t.id} className="hung relative -mt-1 w-64 shrink-0 lg:w-88">
              <Link href={product ? `/design/${product.id}?${query}` : "/products"} className="group block pt-3 text-center font-semibold">
                <FlatShirt hex={fabric.hex} className="transition-[rotate,scale] duration-300 ease-out group-hover:-rotate-2 group-hover:scale-103">
                  <TemplateArt template={t} fabric={fabric} />
                </FlatShirt>
                {t.name}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
