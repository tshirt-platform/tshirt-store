import { z } from "zod"
import { env } from "@/lib/env"
import { BackendError, ShownError } from "@/lib/errors"
import { readRefusal, type Refusal } from "@/lib/refusals"
import { t } from "@/lib/texts"

const jobSchema = z.object({
  job: z.object({
    id: z.string().min(1),
    status: z.enum(["running", "done", "failed"]),
    pictures: z.number().int().min(0).max(8),
    message: z.string().nullable(),
    code: z.string().nullish(),
  }),
})
export type PictureJob = z.infer<typeof jobSchema>["job"]

export interface PictureOrder {
  /** The same for every try of one click: the server then draws, and pays, once */
  request_key: string
  visitor: string
  prompt: string
  cloth: "light" | "dark"
  bot_token?: string
}

/** The server's own answer, as opposed to a line that broke off: asking again would bring the same */
export class PictureRefusal extends BackendError {
  override name = "PictureRefusal"
}

/** Why a job came to nothing */
export const refusalOf = ({ code, message }: PictureJob): Refusal => ({ code: code ?? undefined, message: message ?? undefined })

/** The server has cleared the pictures. Any other answer, such as too many downloads, leaves them there */
export const isGone = (e: unknown): boolean => e instanceof PictureRefusal && e.status === 404

/** For a whole answer */
const PATIENCE_MS = 60_000
/** Four pictures of some megabytes come at once, and a phone may be slow */
const DOWNLOAD_MS = 5 * 60_000

async function call(path: string, init: RequestInit = {}, patience = PATIENCE_MS): Promise<Response> {
  const res = await fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/ai-pictures${path}`, {
    ...init,
    signal: AbortSignal.timeout(patience),
    headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY, ...(init.body ? { "content-type": "application/json" } : {}) },
  })
  if (res.ok) return res
  const refusal = readRefusal(await res.json().catch(() => null))
  // 503 is the shop's own answer too: the tool was switched off in the meantime
  if (refusal.message && (res.status < 500 || res.status === 503)) throw new PictureRefusal(res.status, refusal)
  // Any other fault may pass, so it is not taken for an answer to the request
  throw refusal.code ? new BackendError(res.status, refusal) : new ShownError(t("ai.busy"))
}

const jobOf = async (res: Response): Promise<PictureJob> => jobSchema.parse(await res.json()).job

export const startPictures = async (order: PictureOrder): Promise<PictureJob> =>
  jobOf(await call("", { method: "POST", body: JSON.stringify(order) }))

export const fetchPictureJob = async (id: string): Promise<PictureJob> =>
  jobOf(await call(`/${encodeURIComponent(id)}`, { cache: "no-store" }))

export const fetchPicture = async (id: string, index: number): Promise<Blob> =>
  (await call(`/${encodeURIComponent(id)}/${index}`, {}, DOWNLOAD_MS)).blob()
