import Link from "next/link"
import { findGarmentColor } from "@tshirt-platform/shared"
import type { GarmentContext } from "@/lib/print/garment"
import { madeColors } from "@/lib/product/choice"
import { templatesFor } from "@/lib/templates/list"
import { Section } from "./Section"
import { TemplateArt } from "./TemplateArt"

/** The ready-made designs offered for this product, each on a cloth it is made in. Nothing when there are none */
export async function TemplateSlot({ garment }: { garment: GarmentContext }) {
  const templates = await templatesFor(garment.productId)
  if (templates.length === 0) return null
  const made = madeColors(garment)
  return (
    <Section id="mau" title="Mẫu cho sản phẩm này">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
        {templates.map((t) => {
          const fabric = findGarmentColor(t.cloth, made) ?? made[0] ?? garment.color
          const query = new URLSearchParams({ ...(made.length > 0 && { color: fabric.name }), template: t.id })
          return (
            <li key={t.id}>
              <Link href={`/design/${garment.productId}?${query}`} className="group block font-semibold">
                <span
                  className="@container mb-2 grid aspect-square place-content-center overflow-hidden px-4 outline-[2.5px] outline-ink group-hover:outline-[4px] *:w-full"
                  style={{ backgroundColor: fabric.hex }}
                >
                  <TemplateArt template={t} fabric={fabric} />
                </span>
                {t.name}
              </Link>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
