import { z } from "zod"
import { mockupIdSchema } from "@/lib/mockup/types"
import { callRenderService } from "@/lib/mockup/upstream"

export const runtime = "nodejs"

const MAX_ARTWORK_BYTES = 40 * 1024 * 1024

const fieldsSchema = z.object({
  mockupId: mockupIdSchema,
  garmentHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  width: z.coerce.number().int().min(200).max(1400),
})

// The render service is internal; browsers reach it only through here
export async function POST(req: Request): Promise<Response> {
  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return Response.json({ error: "Invalid form data" }, { status: 400 })
  }

  const fields = fieldsSchema.safeParse({
    mockupId: form.get("mockupId"),
    garmentHex: form.get("garmentHex"),
    width: form.get("width"),
  })
  const artwork = form.get("artwork")
  if (!fields.success || !(artwork instanceof Blob)) {
    return Response.json({ error: "Invalid preview request" }, { status: 400 })
  }
  if (artwork.size === 0 || artwork.size > MAX_ARTWORK_BYTES) {
    return Response.json({ error: "Artwork has an unsupported size" }, { status: 413 })
  }

  const upstream = new FormData()
  upstream.set("artwork", artwork, "artwork.png")
  upstream.set("mockup_id", fields.data.mockupId)
  upstream.set("garment_hex", fields.data.garmentHex)
  upstream.set("out_width", String(fields.data.width))

  try {
    const res = await callRenderService("/render", { method: "POST", body: upstream })
    if (!res.ok) {
      // 404/409/422 mean this mockup cannot render; anything else is an outage
      const status = [404, 409, 422].includes(res.status) ? res.status : 502
      return Response.json({ error: "Preview unavailable" }, { status })
    }
    return new Response(await res.arrayBuffer(), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" },
    })
  } catch {
    return Response.json({ error: "Preview service unreachable" }, { status: 502 })
  }
}
