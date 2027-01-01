import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/common/JsonLd"
import { ClothFacts, OrderFacts, PrintFacts } from "@/components/product/ProductFacts"
import { ProductView } from "@/components/product/ProductView"
import { RelatedProducts } from "@/components/product/RelatedProducts"
import { TemplateSlot } from "@/components/product/TemplateSlot"
import { offeredTiers } from "@/lib/discounts/offered"
import { kindName } from "@/lib/print/garment-words"
import { clothFacts, garmentOf, getProduct, photosOf } from "@/lib/product/detail"
import { closedReason, madeColors, pricedVariants } from "@/lib/product/choice"
import { absoluteUrl, breadcrumbJsonLd, productJsonLd, sharePicturePath } from "@/lib/seo"
import { pageMetadata } from "@/lib/site/metadata"
import { getSite } from "@/lib/site/site"
import { t } from "@/lib/texts"

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ color?: string | string[] }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { id } = await props.params
  const [product, { brand }] = await Promise.all([getProduct(id), getSite()])
  if (!product) return { title: t("product.notFound") }
  const description = product.description || t("product.description", { name: product.title })
  const { color } = await props.searchParams
  const [photo] = photosOf(product)
  // Someone who shares it in red means the red one; otherwise the shop's own photo comes first
  const image = photo && !color ? { url: photo } : { url: sharePicturePath(id, Array.isArray(color) ? color[0] : color, brand.colors.sun), width: 1200, height: 630 }
  return pageMetadata({ title: product.title, description, path: `/products/${product.id}`, images: [{ ...image, alt: product.title }] })
}

export default async function ProductDetailPage(props: Props) {
  const { id } = await props.params
  const [product, tiers, site] = await Promise.all([getProduct(id), offeredTiers(), getSite()])
  if (!product) notFound()

  const garment = garmentOf(product)
  const photos = photosOf(product)
  const kind = { name: kindName(garment.shirtType), path: `/products?type=${garment.shirtType}` }
  const facts = clothFacts(product)
  const structured = [
    productJsonLd({
      ...product,
      thumbnail: null,
      variants: pricedVariants(garment.variants).map((v) => ({ calculated_price: { calculated_amount: v.price } })),
      images: (photos.length > 0 ? photos : [absoluteUrl(sharePicturePath(product.id, undefined, site.brand.colors.sun))]).map((url) => ({ url })),
      material: facts.material.join(". "),
      colors: madeColors(garment).map((c) => c.name),
      soldOut: closedReason(garment) !== null,
    }),
    breadcrumbJsonLd([{ name: t("product.products"), path: "/products" }, kind, { name: product.title, path: `/products/${product.id}` }]),
  ]

  return (
    <>
      {structured.map((data) => (
        <JsonLd key={data["@type"]} data={data} />
      ))}
      <nav aria-label={t("product.path")} className="border-b-[2.5px] border-ink bg-white px-2 lg:px-6">
        <ol className="flex text-[15px]">
          <li className="flex items-center"><Link href="/products" className="flex h-11 items-center px-2 underline underline-offset-4">{t("product.products")}</Link><span aria-hidden>/</span></li>
          <li><Link href={kind.path} className="flex h-11 items-center px-2 underline underline-offset-4">{kind.name}</Link></li>
        </ol>
      </nav>
      <ProductView key={product.id} start={garment} title={product.title} description={product.description ?? null} photos={photos} tiers={tiers}>
        <ClothFacts {...facts} />
        <PrintFacts garment={garment} />
        <Suspense>
          <TemplateSlot garment={garment} />
        </Suspense>
        <OrderFacts delivery={site.delivery} />
        <Suspense>
          <RelatedProducts id={product.id} type={garment.shirtType} />
        </Suspense>
      </ProductView>
    </>
  )
}
