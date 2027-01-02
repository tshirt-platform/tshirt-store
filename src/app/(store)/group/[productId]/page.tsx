import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { FamilyBuilder } from "@/components/family/FamilyBuilder"
import { groupGarments } from "@/lib/family/garments"
import { withColor } from "@/lib/print/garment"
import { madeColorNamed } from "@/lib/product/choice"
import { getProduct } from "@/lib/product/detail"
import { privateMetadata } from "@/lib/site/metadata"
import { getSite } from "@/lib/site/site"
import { t } from "@/lib/texts"

export async function generateMetadata(): Promise<Metadata> {
  await getSite()
  return privateMetadata(t("meta.family"))
}

export default async function GroupPage(props: {
  params: Promise<{ productId: string }>
  searchParams: Promise<{ color?: string | string[]; edit?: string | string[] }>
}) {
  const [{ productId }, { color, edit }] = await Promise.all([props.params, props.searchParams])
  const [garments] = await Promise.all([groupGarments(), getSite()])
  const own = garments.find((g) => g.productId === productId)
  const editId = typeof edit === "string" ? edit : null
  // A group in the cart may hold a product that is off sale by now; the others can still be changed
  const first = own ?? (editId ? garments[0] : undefined)
  if (!first) {
    if (!(await getProduct(productId))) notFound()
    return <p className="px-4 py-24 text-center text-lg font-semibold">{t("family.closed")}</p>
  }
  const wanted = typeof color === "string" ? madeColorNamed(first, color) : null
  return <FamilyBuilder key={`${productId}|${editId ?? ""}`} garments={garments} first={wanted ? withColor(first, wanted) : first} editId={editId} />
}
