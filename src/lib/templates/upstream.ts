import { env } from "@/lib/env"

const TIMEOUT_MS = 10_000

const ask = (path: string, signal: AbortSignal) =>
  fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/design-templates${path}`, {
    headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
    signal,
    cache: "no-store",
  })

/** Asks the backend for the list, from this server. All of it has to be there in time */
export const callForList = (query: string): Promise<Response> => ask(query, AbortSignal.timeout(TIMEOUT_MS))

/**
 * Asks for a picture. Only the wait for an answer is limited: how long 10 MB take depends on the customer's line.
 * `left` ends it when nobody is waiting for the picture any more.
 */
export async function callForPicture(path: string, left: AbortSignal): Promise<Response> {
  const late = new AbortController()
  const timer = setTimeout(() => late.abort(), TIMEOUT_MS)
  try {
    return await ask(path, AbortSignal.any([left, late.signal]))
  } finally {
    clearTimeout(timer)
  }
}
