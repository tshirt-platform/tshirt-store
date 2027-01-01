import { z } from "zod"
import { withColor } from "@/lib/print/garment"
import { sharePicture } from "@/lib/print/share-picture"
import { madeColorNamed } from "@/lib/product/choice"
import { garmentOf, getProduct } from "@/lib/product/detail"
import { loadSite } from "@/lib/site/load"

const input = z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/), color: z.string().max(80).nullable() })

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const parsed = input.safeParse({ id: (await props.params).id, color: new URL(request.url).searchParams.get("color") })
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 })
  try {
    const product = await getProduct(parsed.data.id)
    if (!product) return Response.json({ error: "No such product" }, { status: 404 })
    const garment = garmentOf(product)
    const picture = await sharePicture(withColor(garment, madeColorNamed(garment, parsed.data.color) ?? garment.color), (await loadSite()).brand.colors.sun)
    return new Response(new Uint8Array(picture), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    })
  } catch (e) {
    console.error("[share picture]", e)
    return Response.json({ error: "The picture could not be made" }, { status: 502 })
  }
}
