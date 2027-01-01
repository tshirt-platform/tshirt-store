import { z } from "zod"
import { env } from "@/lib/env"

/** The editor waits for this, and can do without */
const TIMEOUT_MS = 3_000

const schema = z.object({ offered: z.boolean(), per_request: z.number().int().positive(), bot_check: z.string().nullish() })

/** What the editor has to know about drawing pictures; null when the shop has it off or the backend is away */
export type PictureOffer = {
  perRequest: number
  /** The public key of the bot check; null while the shop has it off */
  botCheck: string | null
} | null

/** Server only, like the list of templates */
export async function offeredPictures(): Promise<PictureOffer> {
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/ai-pictures`, {
      headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    })
    if (!res.ok) throw new Error(`The backend answered ${res.status}`)
    const { offered, per_request, bot_check } = schema.parse(await res.json())
    return offered ? { perRequest: per_request, botCheck: bot_check ?? null } : null
  } catch (e) {
    console.error("[ai-pictures]", e)
    return null
  }
}
