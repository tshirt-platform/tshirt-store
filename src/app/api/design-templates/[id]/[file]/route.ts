import { z } from "zod"
import { callForPicture } from "@/lib/templates/upstream"

export const runtime = "nodejs"

const paramsSchema = z.object({ id: z.string().regex(/^[\w-]{1,64}$/), file: z.enum(["picture", "thumb"]) })
const versionSchema = z.string().regex(/^[\w-]{1,64}$/).catch("")
const PICTURES = ["image/png", "image/webp", "image/jpeg"]

/** A template's picture from this site's own address, so that a canvas may read it whatever the bucket allows */
export async function GET(req: Request, props: { params: Promise<{ id: string; file: string }> }): Promise<Response> {
  const params = paramsSchema.safeParse(await props.params)
  if (!params.success) return Response.json({ error: "Not found" }, { status: 404 })
  const { id, file } = params.data
  const version = versionSchema.parse(new URL(req.url).searchParams.get("v"))
  try {
    const res = await callForPicture(`/${id}/${file}?v=${version}`, req.signal)
    const type = res.headers.get("content-type") ?? ""
    if (!res.ok || !res.body || !PICTURES.includes(type)) {
      return Response.json({ error: "Picture unavailable" }, { status: res.status === 404 ? 404 : 502 })
    }
    return new Response(res.body, {
      headers: {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        // The backend knows whether this version is the current one
        "Cache-Control": res.headers.get("cache-control") ?? "no-store",
      },
    })
  } catch {
    return Response.json({ error: "Picture unavailable" }, { status: 502 })
  }
}
