import sharp from "sharp"
import { z } from "zod"
import { env } from "@/lib/env"

export const runtime = "nodejs"

const paramsSchema = z.object({
  designId: z.string().regex(/^[A-Za-z0-9-]{8,64}$/),
  side: z.enum(["front", "back"]),
})
const WIDTH = 700
/** A print file at 300 DPI is some 24 megapixels */
const MAX_PIXELS = 60_000_000

/** A small copy of a print file for the 3D scene. The file itself can be 40 MB, too much for a phone */
export async function GET(_req: Request, ctx: { params: Promise<{ designId: string; side: string }> }): Promise<Response> {
  const params = paramsSchema.safeParse(await ctx.params)
  if (!params.success) return Response.json({ error: "Invalid design" }, { status: 400 })
  const { designId, side } = params.data
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/designs/${designId}/${side}/png`, {
      headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    })
    if (!res.ok) return Response.json({ error: "Design unavailable" }, { status: res.status === 404 ? 404 : 502 })
    const small = await sharp(Buffer.from(await res.arrayBuffer()), { limitInputPixels: MAX_PIXELS })
      .resize({ width: WIDTH, withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer()
    return new Response(new Uint8Array(small), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=86400" },
    })
  } catch (e) {
    console.error("[design-art]", e)
    return Response.json({ error: "Design unavailable" }, { status: 502 })
  }
}
