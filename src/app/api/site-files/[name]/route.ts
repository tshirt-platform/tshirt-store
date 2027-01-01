import { z } from "zod"
import { callForFile } from "@/lib/site/upstream"

export const runtime = "nodejs"

const paramsSchema = z.object({ name: z.string().regex(/^[\w-]{1,128}\.[a-z0-9]{2,5}$/i) })
const PICTURES = ["image/png", "image/webp", "image/jpeg", "image/gif", "image/avif", "image/svg+xml", "image/x-icon", "image/vnd.microsoft.icon"]

/** A picture the shop uploaded for its site. A name is never used twice, so the backend lets it keep for long */
export async function GET(req: Request, props: { params: Promise<{ name: string }> }): Promise<Response> {
  const params = paramsSchema.safeParse(await props.params)
  if (!params.success) return Response.json({ error: "Not found" }, { status: 404 })
  try {
    const res = await callForFile(params.data.name, req.signal)
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase()
    if (!res.ok || !res.body || !PICTURES.includes(type)) {
      return Response.json({ error: "Picture unavailable" }, { status: res.status === 404 ? 404 : 502 })
    }
    return new Response(res.body, {
      headers: {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        // A drawing can hold a script, which would run as this site when the file is opened by itself
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        "Cache-Control": res.headers.get("cache-control") ?? "no-store",
      },
    })
  } catch {
    return Response.json({ error: "Picture unavailable" }, { status: 502 })
  }
}
