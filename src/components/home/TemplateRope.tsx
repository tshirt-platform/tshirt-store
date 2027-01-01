import Link from "next/link"
import { FlatShirt } from "@/components/product/FlatGarment"
import { TemplateArt } from "@/components/product/TemplateArt"
import type { DesignTemplate } from "@/lib/canvas/templates"
import type { CatalogItem } from "@/lib/product/catalog"
import { HEADING, headingSize } from "@/lib/site/fit-text"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { DEFAULT_GARMENT_COLORS, findGarmentColor } from "@tshirt-platform/shared"

interface Props {
  title: string
  note: string
  anchor: string
  templates: DesignTemplate[]
  /** The shirt they open on; null when the shop has none to show */
  product: Pick<CatalogItem, "id" | "colors"> | null
}

/** Ready-made designs, pegged to a line. Each opens in the editor on the shirt it hangs on */
export function TemplateRope({ title, note, anchor, templates, product }: Props) {
  if (templates.length === 0) return null
  // The colours this shirt is sold in, or the link would open on another one than it shows
  const colors = product?.colors.length ? product.colors : DEFAULT_GARMENT_COLORS
  return (
    <section id={anchor} aria-labelledby="templates" className="overflow-clip py-20 lg:py-32">
      <h2 id="templates" className={cn("display px-4 wrap-anywhere lg:px-8", headingSize(title, HEADING))}>{title}</h2>
      {note && <p className="mt-3 max-w-[60ch] px-4 text-lg whitespace-pre-line wrap-anywhere lg:px-8">{note}</p>}
      <ul className="relative mt-10 flex overflow-x-auto px-4 pt-6 pb-4 [scrollbar-width:none] before:sticky before:left-0 before:-mr-[100vw] before:h-1 before:w-screen before:shrink-0 before:bg-ink lg:mt-14 lg:px-8">
        {templates.map((template) => {
          const fabric = findGarmentColor(template.cloth, colors) ?? findGarmentColor(t("start.color"), colors) ?? colors[0]
          const query = new URLSearchParams({ color: fabric.name, template: template.id })
          return (
            <li key={template.id} className="hung relative -mt-1 w-64 shrink-0 lg:w-88">
              <Link href={product ? `/design/${product.id}?${query}` : "/products"} className="group block pt-3 text-center font-semibold">
                <FlatShirt hex={fabric.hex} className="transition-[rotate,scale] duration-300 ease-out group-hover:-rotate-2 group-hover:scale-103">
                  <TemplateArt template={template} fabric={fabric} />
                </FlatShirt>
                {template.name}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
