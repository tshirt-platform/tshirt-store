import type { Metadata, Viewport } from "next"
import { notFound } from "next/navigation"
import { offeredPictures } from "@/lib/ai-pictures/offer"
import { resolveGarment, type GarmentInput } from "@/lib/print/resolve-garment"
import { getProduct } from "@/lib/product/detail"
import { toVariantChoices } from "@/lib/product/variants"
import { offeredTemplates } from "@/lib/templates/list"
import { DesignEditorLoader } from "./DesignEditorLoader"

export const metadata: Metadata = {
  title: "Thiết kế",
  // The editor is an app screen, not content
  robots: { index: false, follow: false },
}

// The keyboard of a phone pushes the panel up instead of covering it
export const viewport: Viewport = { interactiveWidget: "resizes-content", viewportFit: "cover" }

export default async function DesignPage(props: {
  params: Promise<{ productId: string }>
  searchParams: Promise<GarmentInput["search"]>
}) {
  const { productId } = await props.params
  const search = await props.searchParams
  const blank = resolveGarment({ productId, search })
  const editing = blank.editLineItemId !== null
  // The design in a cart line can be looked at while the shop's server is away; a new one would start on the wrong garment
  const [product, offered, pictures] = await Promise.all([
    getProduct(productId).catch((e: unknown) => {
      if (editing) return null
      throw e
    }),
    offeredTemplates(productId),
    offeredPictures(),
  ])
  if (!product && !editing) notFound()

  const garment = product
    ? resolveGarment({ productId, title: product.title, handle: product.handle, metadata: product.metadata, variants: toVariantChoices(product), search })
    : blank

  // A cart line edited with stand-in measurements would be printed in the wrong place
  const lost = product === null
  return <DesignEditorLoader garment={lost ? { ...garment, printBroken: true } : garment} offered={offered} pictures={pictures} />
}
