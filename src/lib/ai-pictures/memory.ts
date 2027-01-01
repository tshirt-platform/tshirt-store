import { z } from "zod"

const VISITOR = "tshirt.visitor.v1"
const LAST = "tshirt.ai-pictures.v1"
const UNANSWERED = "tshirt.ai-pictures.sent.v1"
/** The server forgets pictures after a week */
const KEEP_MS = 6 * 24 * 3600_000

const jobSchema = z.object({ id: z.string().min(1), prompt: z.string(), at: z.number() })
/** `before` is the request to go back to when this one comes to nothing */
const lastSchema = jobSchema.extend({ before: jobSchema.nullish() })
export type LastPictures = z.infer<typeof lastSchema>

const unansweredSchema = z.object({ key: z.uuid(), prompt: z.string().min(1), at: z.number() })
export type Unanswered = z.infer<typeof unansweredSchema>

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

/** Nothing when it is missing, damaged, too old, or storage is blocked */
function read<T extends { at: number }>(name: string, schema: z.ZodType<T>, now: number): T | null {
  try {
    const found = schema.safeParse(JSON.parse(window.localStorage.getItem(name) ?? "null"))
    return found.success && now - found.data.at < KEEP_MS ? found.data : null
  } catch {
    return null
  }
}

function write(name: string, value: object | null): void {
  try {
    if (value) window.localStorage.setItem(name, JSON.stringify(value))
    else window.localStorage.removeItem(name)
  } catch {
    // Only a reload would miss it
  }
}

/** The newest request, so that a reload does not lose pictures that were paid for */
export const readLast = (now = Date.now()): LastPictures | null => read(LAST, lastSchema, now)
export const saveLast = (last: LastPictures | null): void => write(LAST, last)

/** A request that was sent and not answered: sent again with its key, it is not drawn or counted twice */
export const readUnanswered = (now = Date.now()): Unanswered | null => read(UNANSWERED, unansweredSchema, now)
export const saveUnanswered = (request: Unanswered | null): void => write(UNANSWERED, request)
