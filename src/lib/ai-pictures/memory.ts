import { z } from "zod"

const VISITOR = "tshirt.visitor.v1"
const LAST = "tshirt.ai-pictures.v1"
/** The server forgets pictures after a week */
const KEEP_MS = 6 * 24 * 3600_000

const lastSchema = z.object({ id: z.string().min(1), prompt: z.string(), at: z.number() })
export type LastPictures = z.infer<typeof lastSchema>

/** When storage is blocked, one id for as long as the page is open */
let spare: string | null = null

/** A random number that only tells this browser from others, for the daily limit */
export function visitorId(): string {
  try {
    const known = window.localStorage.getItem(VISITOR)
    if (known && z.uuid().safeParse(known).success) return known
    const fresh = spare ?? crypto.randomUUID()
    spare = fresh
    window.localStorage.setItem(VISITOR, fresh)
    return fresh
  } catch {
    spare ??= crypto.randomUUID()
    return spare
  }
}

/** The newest request, so that a reload does not lose pictures that were paid for */
export function readLast(now = Date.now()): LastPictures | null {
  try {
    const last = lastSchema.safeParse(JSON.parse(window.localStorage.getItem(LAST) ?? "null"))
    return last.success && now - last.data.at < KEEP_MS ? last.data : null
  } catch {
    return null
  }
}

export function saveLast(last: LastPictures | null): void {
  try {
    if (last) window.localStorage.setItem(LAST, JSON.stringify(last))
    else window.localStorage.removeItem(LAST)
  } catch {
    // Only a reload would miss it
  }
}
