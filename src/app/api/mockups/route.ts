import { z } from "zod"
import { mockupIdSchema, mockupSchema } from "@/lib/mockup/types"
import { callRenderService } from "@/lib/mockup/upstream"

export const runtime = "nodejs"

const MAX_IDS = 40
const querySchema = z.array(mockupIdSchema).min(1).max(MAX_IDS)
// Photos an admin has not approved yet never leave this route
const checkedSchema = mockupSchema.extend({ checked: z.literal(true) })

/** ?ids=a,b,c -> those mockups, in that order, without the unknown and unapproved ones */
export async function GET(req: Request): Promise<Response> {
  const ids = querySchema.safeParse(new URL(req.url).searchParams.get("ids")?.split(","))
  if (!ids.success) return Response.json({ error: "Invalid mockup ids" }, { status: 400 })

  try {
    const res = await callRenderService("/mockups")
    if (!res.ok) return Response.json({ error: "Mockups unavailable" }, { status: 502 })
    const all = z.array(z.unknown()).parse(await res.json())
    const usable = new Map(
      all.flatMap((raw) => {
        const parsed = checkedSchema.safeParse(raw)
        return parsed.success ? [[parsed.data.id, mockupSchema.parse(parsed.data)] as const] : []
      })
    )
    const mockups = ids.data.flatMap((id) => usable.get(id) ?? [])
    return Response.json({ mockups }, { headers: { "Cache-Control": "public, max-age=60" } })
  } catch {
    return Response.json({ error: "Mockups unavailable" }, { status: 502 })
  }
}
