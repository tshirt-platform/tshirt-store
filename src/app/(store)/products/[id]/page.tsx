import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { medusa } from "@/lib/medusa"
import { getRegionId } from "@/lib/product/region"
import { realPhoto } from "@/lib/product/catalog"
import { toVariantChoices } from "@/lib/product/variants"
import { resolveGarment } from "@/lib/print/resolve-garment"
import { ProductBuilder } from "@/components/product/ProductBuilder"
import { productJsonLd, serializeJsonLd } from "@/lib/seo"

type ProductImage = { url: string }
type OptionValue = { value: string }
type ProductOption = { id: string; title: string; values: OptionValue[] }
type VariantOption = { option_id: string; value: string }
type Variant = {
  id: string
  options?: VariantOption[] | null
  calculated_price?: { calculated_amount: number } | null
}

type Product = {
  id: string
  title: string
  handle: string | null
  description: string | null
  thumbnail: string | null
  images?: ProductImage[] | null
  options?: ProductOption[] | null
  variants?: Variant[] | null
  metadata?: Record<string, unknown> | null
}

async function getProduct(id: string): Promise<Product | null> {
  try {
    const regionId = await getRegionId()
    const { product } = await medusa.store.product.retrieve(id, {
      region_id: regionId,
      fields: "+metadata,+variants.calculated_price,*variants.options,*options,*options.values",
    })
    return product as Product
  } catch {
    return null
  }
}

export async function generateMetadata(props: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await props.params
  const product = await getProduct(id)
  if (!product) return { title: "Sản phẩm không tìm thấy" }
  const description = product.description ?? `Thiết kế ${product.title} theo ý bạn với editor trực tuyến.`
  const image = realPhoto(product.thumbnail) ?? realPhoto(product.images?.[0]?.url)
  return {
    title: product.title,
    description,
    alternates: { canonical: `/products/${product.id}` },
    openGraph: {
      title: product.title,
      description,
      type: "website",
      url: `/products/${product.id}`,
      ...(image ? { images: [{ url: image, alt: product.title }] } : {}),
    },
  }
}

export default async function ProductDetailPage(props: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ color?: string }>
}) {
  const { id } = await props.params
  const product = await getProduct(id)

  if (!product) {
    notFound()
  }

  const photos = [product.thumbnail, ...(product.images?.map((img) => img.url) ?? [])].flatMap((url) => realPhoto(url) ?? [])
  const garment = resolveGarment({
    productId: product.id,
    title: product.title,
    handle: product.handle,
    metadata: product.metadata,
    variants: toVariantChoices(product),
    search: { color: (await props.searchParams).color },
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd({ ...product, thumbnail: null, images: photos.map((url) => ({ url })) })) }}
      />
      {/* The thumbnail is normally also the first image; each is listed once */}
      <ProductBuilder start={garment} title={product.title} description={product.description} photos={[...new Set(photos)]} />
    </>
  )
}
