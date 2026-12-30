import { z } from "zod"
import { MOCKUP_FILES, mockupIdSchema } from "@/lib/mockup/types"
import { callRenderService } from "@/lib/mockup/upstream"

export const runtime = "nodejs"

const paramsSchema = z.object({ id: mockupIdSchema, file: z.enum(MOCKUP_FILES) })

/** One layer of a mockup. Asked for with ?v=<version>, which changes with the picture, so it keeps for ever */
export async function GET(req: Request, props: { params: Promise<{ id: string; file: string }> }): Promise<Response> {
  const params = paramsSchema.safeParse(await props.params)
  if (!params.success) return Response.json({ error: "Not found" }, { status: 404 })

  try {
    const res = await callRenderService(`/mockups/${params.data.id}/files/${params.data.file}`)
    if (!res.ok || !res.body) {
      return Response.json({ error: "Layer unavailable" }, { status: res.status === 404 ? 404 : 502 })
    }
    const versioned = /^\d+$/.test(new URL(req.url).searchParams.get("v") ?? "")
    return new Response(res.body, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": versioned ? "public, max-age=31536000, immutable" : "no-store",
      },
    })
  } catch {
    return Response.json({ error: "Layer unavailable" }, { status: 502 })
  }
}
