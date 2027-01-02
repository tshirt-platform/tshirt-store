import { liveAnnouncement } from "@/lib/site/links"
import { loadSite } from "@/lib/site/load"
import { usableOverrides } from "@/lib/texts/overrides"

export const dynamic = "force-dynamic"

/** For a tab that has been open for a while: the texts, what the editor offers, the announcement and whether orders are taken, as they are now */
export async function GET(): Promise<Response> {
  const site = await loadSite()
  return Response.json({ status: site.status, announcement: liveAnnouncement(site), texts: usableOverrides(site.texts), selling: site.selling, design: site.design }, { headers: { "Cache-Control": "no-store" } })
}
