import type { Metadata } from "next"
import { ProductGrid } from "@/components/product/ProductGrid"
import { Pages } from "@/components/shop/Pages"
import { SearchBox } from "@/components/shop/SearchBox"
import { FilterAside, NothingFound, Shelf } from "@/components/shop/Shelf"
import { ShopBar } from "@/components/shop/ShopBar"
import { TypeTiles } from "@/components/shop/TypeTiles"
import { ShopProvider } from "@/hooks/useShop"
import { anyOf, TYPE_LABEL } from "@/lib/print/garment-words"
import { getCatalog, typesIn } from "@/lib/product/catalog"
import { browse, facetsOf } from "@/lib/product/shop"
import { pageMetadata } from "@/lib/site/metadata"
import { getSite } from "@/lib/site/site"
import { filterCount, hrefOf, readQuery, withoutFilters, type SearchParams } from "@/lib/product/shop-query"
import { t } from "@/lib/texts"

type Props = { searchParams: Promise<SearchParams> }

export async function generateMetadata(props: Props): Promise<Metadata> {
  const query = readQuery(await props.searchParams)
  await getSite()
  const kinds = typesIn(await getCatalog().catch(() => [])).filter((type) => type !== "other").map((type) => TYPE_LABEL[type].toLowerCase())
  const title = t("shop.title")
  const description = kinds.length > 0 ? t("shop.description", { kinds: anyOf(kinds) }) : t("shop.description.plain")
  // Every mix of filters is the same shop to a search engine; its further pages are not
  return pageMetadata({ title, description, path: hrefOf({ ...withoutFilters(query), sort: "price", page: filterCount(query) > 0 ? 1 : query.page }) })
}

export default async function ProductsPage(props: Props) {
  const query = readQuery(await props.searchParams)
  const [catalog, { selling }] = await Promise.all([getCatalog(), getSite()])
  const facets = facetsOf(catalog, query)
  const { items, total, page, pages } = browse(catalog, query, selling.perPage)
  const tiles = facets.types.flatMap(({ value }) => {
    const example = catalog.find((p) => p.garment.shirtType === value)
    return example ? [{ type: value, garment: example.garment }] : []
  })

  return (
    <ShopProvider query={query}>
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-b-[2.5px] border-ink bg-sun px-4 pt-8 pb-7 lg:px-8 lg:pt-14 lg:pb-9">
        <h1 className="display text-7xl lg:text-[8.5rem]">{t("shop.title")}</h1>
        {catalog.length > 1 && <div className="w-full pr-1.5 sm:w-96"><SearchBox /></div>}
      </div>
      <TypeTiles tiles={tiles} total={catalog.length} />
      {catalog.length === 0 ? (
        <p className="px-4 py-24 text-lg lg:px-8">{t("shop.empty")}</p>
      ) : (
        <div className="lg:flex">
          <FilterAside facets={facets} />
          <section aria-label={t("shop.list")} className="min-w-0 flex-1 px-4 pt-5 pb-14 lg:px-8 lg:pt-8 lg:pb-20">
            <ShopBar facets={facets} total={total} />
            <Shelf>
              {total === 0 ? <NothingFound /> : <ProductGrid items={items} wanted={query.colors} />}
              <Pages query={query} page={page} pages={pages} />
            </Shelf>
          </section>
        </div>
      )}
    </ShopProvider>
  )
}
