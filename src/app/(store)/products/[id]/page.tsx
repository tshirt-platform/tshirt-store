import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ClothFacts, OrderFacts, PrintFacts } from "@/components/product/ProductFacts"
import { ProductGrid } from "@/components/product/ProductGrid"
import { ProductView } from "@/components/product/ProductView"
import { TemplateSlot } from "@/components/product/TemplateSlot"
import { TYPE_LABEL } from "@/lib/print/garment-words"
import { getCatalog, relatedTo } from "@/lib/product/catalog"
import { clothFacts, garmentOf, getProduct, photosOf } from "@/lib/product/detail"
import { closedReason, madeColors } from "@/lib/product/choice"
import { absoluteUrl, breadcrumbJsonLd, productJsonLd, serializeJsonLd, sharePicturePath } from "@/lib/seo"

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ color?: string | string[] }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { id } = await props.params
  const product = await getProduct(id)
  if (!product) return { title: "Sản phẩm không tìm thấy" }
  const description = product.description ?? `Thiết kế ${product.title} theo ý bạn với editor trực tuyến.`
  const { color } = await props.searchParams
  const [photo] = photosOf(product)
  // Someone who shares it in red means the red one; otherwise the shop's own photo comes first
  const image = photo && !color ? { url: photo } : { url: sharePicturePath(id, Array.isArray(color) ? color[0] : color), width: 1200, height: 630 }
  return {
    title: product.title,
    description,
    alternates: { canonical: `/products/${product.id}` },
    openGraph: {
      title: product.title,
      description,
      type: "website",
      url: `/products/${product.id}`,
      images: [{ ...image, alt: product.title }],
    },
  }
}

const RELATED = 4

export default async function ProductDetailPage(props: Props) {
  const { id } = await props.params
  // The page is whole without the others, so their failure is not its own
  const [product, catalog] = await Promise.all([getProduct(id), getCatalog().catch(() => [])])
  if (!product) notFound()

  const garment = garmentOf(product)
  const photos = photosOf(product)
  const related = relatedTo(product.id, garment.shirtType, catalog, RELATED)
  const kind = { name: garment.shirtType === "other" ? "Sản phẩm khác" : TYPE_LABEL[garment.shirtType], path: `/products?type=${garment.shirtType}` }
  const facts = clothFacts(product)
  const structured = [
    productJsonLd({
      ...product,
      thumbnail: null,
      images: (photos.length > 0 ? photos : [absoluteUrl(sharePicturePath(product.id))]).map((url) => ({ url })),
      material: facts.material.join(". "),
      colors: madeColors(garment).map((c) => c.name),
      soldOut: closedReason(garment) !== null,
    }),
    breadcrumbJsonLd([{ name: "Sản phẩm", path: "/products" }, kind, { name: product.title, path: `/products/${product.id}` }]),
  ]

  return (
    <>
      {structured.map((data) => (
        <script key={data["@type"]} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
      ))}
      <nav aria-label="Đường dẫn" className="border-b-[2.5px] border-ink bg-white px-2 lg:px-6">
        <ol className="flex text-[15px]">
          <li className="flex items-center"><Link href="/products" className="flex h-11 items-center px-2 underline underline-offset-4">Sản phẩm</Link><span aria-hidden>/</span></li>
          <li><Link href={kind.path} className="flex h-11 items-center px-2 underline underline-offset-4">{kind.name}</Link></li>
        </ol>
      </nav>
      <ProductView key={product.id} start={garment} title={product.title} description={product.description ?? null} photos={photos}>
        <ClothFacts {...facts} />
        <PrintFacts garment={garment} />
        <TemplateSlot productId={product.id} />
        <OrderFacts />
        {related.length > 0 && (
          <section aria-labelledby="related" className="border-ink px-4 pt-12 pb-14 max-lg:border-t-[2.5px] lg:px-8 lg:py-20">
            <h2 id="related" className="display text-5xl lg:text-7xl">Xem thêm</h2>
            <ProductGrid items={related} heading="h3" className="mt-7 md:grid-cols-4 lg:mt-10" />
          </section>
        )}
      </ProductView>
    </>
  )
}
