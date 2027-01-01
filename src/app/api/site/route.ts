import { loadSite } from "@/lib/site/load"
import { usableOverrides } from "@/lib/texts/overrides"

export const dynamic = "force-dynamic"

/** For a tab that has been open for a while: the texts, what the editor offers and whether orders are taken, as they are now */
export async function GET(): Promise<Response> {
  const site = await loadSite()
  return Response.json({ status: site.status, texts: usableOverrides(site.texts), maxQuantity: site.selling.maxQuantity, design: site.design }, { headers: { "Cache-Control": "no-store" } })
}
