import { loadSite } from "@/lib/site/load"
import { paletteOf } from "@/lib/site/palette"

export const dynamic = "force-dynamic"

const SHIRT = "M22 7 11 12 3 24l9 6 4-4v31h32V26l4 4 9-6-8-12-11-5c-2 5-18 5-20 0Z"

/** The tab's icon: the one the shop uploaded, or a shirt in its colours */
export async function GET(): Promise<Response> {
  const { favicon, colors } = (await loadSite()).brand
  // Who asks for /favicon.ico comes here without having read which icon the page names
  if (favicon) return new Response(null, { status: 307, headers: { Location: favicon, "Cache-Control": "public, max-age=60" } })
  const { ink, accent } = paletteOf(colors)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="${SHIRT}" fill="${accent}" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/></svg>`
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=60" } })
}
