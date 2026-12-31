import type { Metadata, Viewport } from "next"
import { medusa } from "@/lib/medusa"
import { resolveGarment, type GarmentInput } from "@/lib/print/resolve-garment"
import { getRegionId } from "@/lib/product/region"
import { toVariantChoices, type ProductOptions, type VariantChoice } from "@/lib/product/variants"
import { offeredTemplates } from "@/lib/templates/list"
import { DesignEditorLoader } from "./DesignEditorLoader"

export const metadata: Metadata = {
  title: "Thiết kế",
  // The editor is an app screen, not content
  robots: { index: false, follow: false },
}

// The keyboard of a phone pushes the panel up instead of covering it
export const viewport: Viewport = { interactiveWidget: "resizes-content", viewportFit: "cover" }

type ProductInfo = {
  title: string
  handle: string | null
  metadata: Record<string, unknown> | null
  variants: VariantChoice[]
}

// Unknown products (e.g. template links) still open the editor with default measurements
async function getProductInfo(id: string): Promise<ProductInfo | null> {
  try {
    const { product } = await medusa.store.product.retrieve(id, {
      region_id: await getRegionId(),
      fields: "id,title,handle,metadata,options.id,options.title,variants.id,*variants.options,+variants.calculated_price",
    })
    return {
      title: product.title,
      handle: product.handle ?? null,
      metadata: (product.metadata as Record<string, unknown> | null) ?? null,
      variants: toVariantChoices(product as ProductOptions),
    }
  } catch {
    return null
  }
}

export default async function DesignPage(props: {
  params: Promise<{ productId: string }>
  searchParams: Promise<GarmentInput["search"]>
}) {
  const { productId } = await props.params
  const search = await props.searchParams
  const [product, offered] = await Promise.all([getProductInfo(productId), offeredTemplates(productId)])

  const garment = resolveGarment({
    productId,
    title: product?.title,
    handle: product?.handle,
    metadata: product?.metadata,
    variants: product?.variants,
    search,
  })

  // A cart line edited with stand-in measurements would be printed in the wrong place
  const lost = product === null && garment.editLineItemId !== null
  return <DesignEditorLoader garment={lost ? { ...garment, printBroken: true } : garment} offered={offered} />
}
