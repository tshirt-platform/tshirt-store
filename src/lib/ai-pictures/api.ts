import { z } from "zod"
import { env } from "@/lib/env"

const jobSchema = z.object({
  job: z.object({
    id: z.string().min(1),
    status: z.enum(["running", "done", "failed"]),
    pictures: z.number().int().min(0).max(8),
    message: z.string().nullable(),
  }),
})
export type PictureJob = z.infer<typeof jobSchema>["job"]

export interface PictureOrder {
  /** The same for every try of one click: the server then draws, and pays, once */
  request_key: string
  visitor: string
  prompt: string
  cloth: "light" | "dark"
}

/** The server's own answer, as opposed to a line that broke off: asking again would bring the same */
export class PictureRefusal extends Error {}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/ai-pictures${path}`, {
    ...init,
    headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY, ...(init.body ? { "content-type": "application/json" } : {}) },
  })
  if (res.ok) return res
  const body = (await res.json().catch(() => null)) as { message?: unknown } | null
  const message = typeof body?.message === "string" ? body.message : null
  if (res.status < 500 && message) throw new PictureRefusal(message)
  // 503 is the shop's own answer too: the tool was switched off in the meantime
  if (res.status === 503 && message) throw new PictureRefusal(message)
  throw new Error("Máy chủ đang bận. Hãy thử lại.")
}

const jobOf = async (res: Response): Promise<PictureJob> => jobSchema.parse(await res.json()).job

export const startPictures = async (order: PictureOrder): Promise<PictureJob> =>
  jobOf(await call("", { method: "POST", body: JSON.stringify(order) }))

export const fetchPictureJob = async (id: string): Promise<PictureJob> =>
  jobOf(await call(`/${encodeURIComponent(id)}`, { cache: "no-store" }))

export const fetchPicture = async (id: string, index: number): Promise<Blob> =>
  (await call(`/${encodeURIComponent(id)}/${index}`)).blob()
