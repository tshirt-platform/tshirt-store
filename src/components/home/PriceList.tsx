import Link from "next/link"
import { formatVND } from "@/lib/format"
import { kindName } from "@/lib/print/garment-words"
import { typesIn, type CatalogItem } from "@/lib/product/catalog"
import { HEADING, headingSize } from "@/lib/site/fit-text"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import type { CatalogPart } from "./TemplatesOn"

/** More than this and the list would be the longest part of the page */
const EACH_BY_NAME = 7

interface Row {
  href: string
  name: string
  price: number
  /** Others of it cost more */
  from: boolean
}

/** Every product with its price, or every kind of product with its lowest when there are many */
export function priceRows(catalog: CatalogItem[]): Row[] {
  if (catalog.length <= EACH_BY_NAME) {
    return catalog.map((p) => ({ href: `/products/${p.id}`, name: p.title, price: p.price, from: p.priceVaries }))
  }
  return typesIn(catalog).map((type) => {
    const all = catalog.filter((p) => p.garment.shirtType === type)
    const open = all.filter((p) => !p.soldOut)
    const kind = open.length > 0 ? open : all
    const price = Math.min(...kind.map((p) => p.price))
    return {
      href: `/products?type=${type}`,
      name: kindName(type),
      price,
      from: kind.some((p) => p.price > price || p.priceVaries),
    }
  })
}

export async function PriceList({ title, note, anchor, coming }: CatalogPart) {
  const catalog = await coming
  if (catalog.length === 0) return null
  return (
    <section id={anchor} aria-labelledby="prices" className="bg-sun px-4 py-20 lg:px-8 lg:py-32">
      <h2 id="prices" className={cn("display wrap-anywhere", headingSize(title, HEADING))}>{title}</h2>
      {note && <p className="mt-4 max-w-[60ch] text-lg font-semibold whitespace-pre-line wrap-anywhere">{note}</p>}
      <ul className="mt-10 lg:mt-16">
        {priceRows(catalog).map(({ href, name, price, from }) => (
          <li key={href} className="border-t-[2.5px] border-ink last:border-b-[2.5px]">
            <Link
              href={href}
              className="display flex flex-wrap items-baseline justify-between gap-x-6 py-5 text-4xl transition-[padding,background-color,color] duration-200 hover:bg-ink hover:px-4 hover:text-white lg:text-7xl"
            >
              <span className="wrap-anywhere">{name}</span>
              <span className="whitespace-nowrap tabular-nums lg:text-6xl">
                {from && <span className="font-sans text-xl font-normal normal-case lg:text-3xl">{t("price.from")} </span>}
                {formatVND(price)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
