import { z } from "zod"
import { ArtError, smallArt } from "@/lib/design/small-art"
import { env } from "@/lib/env"

export const runtime = "nodejs"

const paramsSchema = z.object({
  designId: z.string().regex(/^[A-Za-z0-9-]{8,64}$/),
  side: z.enum(["front", "back"]),
})

/** A small copy of a print file for the 3D scene. The file itself can be 80 MB, too much for a phone */
export async function GET(_req: Request, ctx: { params: Promise<{ designId: string; side: string }> }): Promise<Response> {
  const params = paramsSchema.safeParse(await ctx.params)
  if (!params.success) return Response.json({ error: "Invalid design" }, { status: 400 })
  const path = `${params.data.designId}/${params.data.side}`
  try {
    const small = await smallArt(path, () =>
      fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/designs/${path}/png`, {
        headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
      })
    )
    return new Response(new Uint8Array(small), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400" },
    })
  } catch (e) {
    const status = e instanceof ArtError ? e.status : 502
    if (status !== 404) console.error("[design-art]", e)
    return Response.json({ error: "Design unavailable" }, { status })
  }
}
