import Link from "next/link"
import { FlatShirt } from "@/components/product/FlatGarment"
import { TemplateArt } from "@/components/product/TemplateArt"
import { TEMPLATES } from "@/lib/canvas/templates"
import { findGarmentColor } from "@tshirt-platform/shared"

/** The fabric each template looks best on */
const FABRIC: Record<string, string> = {
  team: "Đỏ",
  "name-number": "Xanh dương",
  group: "Đen",
  shout: "Xanh lá",
  t5: "Trắng",
  t4: "Kem",
  t1: "Vàng",
}

/** Ready-made designs, pegged to a line. Each opens in the editor on the shirt it hangs on */
export function TemplateRope({ productId }: { productId: string | null }) {
  return (
    <section id="mau" aria-labelledby="templates" className="overflow-clip py-20 lg:py-32">
      <h2 id="templates" className="display px-4 text-6xl lg:px-8 lg:text-[9rem]">Lấy một mẫu có sẵn</h2>
      <ul className="relative mt-10 flex overflow-x-auto px-4 pt-6 pb-4 [scrollbar-width:none] before:sticky before:left-0 before:-mr-[100vw] before:h-1 before:w-screen before:shrink-0 before:bg-ink lg:mt-14 lg:px-8">
        {TEMPLATES.map((t) => {
          const fabric = findGarmentColor(FABRIC[t.id] ?? "Trắng")
          if (!fabric) return null
          const query = new URLSearchParams({ color: fabric.name, template: t.id })
          return (
            <li key={t.id} className="hung relative -mt-1 w-64 shrink-0 lg:w-88">
              <Link href={productId ? `/design/${productId}?${query}` : "/products"} className="group block pt-3 text-center font-semibold">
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
