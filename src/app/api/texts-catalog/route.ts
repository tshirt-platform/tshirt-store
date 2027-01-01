import { catalogTexts } from "@/lib/texts/catalog"

export const dynamic = "force-dynamic"

/** Every interface text with our own wording, for the admin page on which a shop changes them. Nothing in it is secret */
export function GET(): Response {
  return Response.json({ texts: catalogTexts() }, { headers: { "Cache-Control": "public, max-age=60" } })
}
