import { env } from "@/lib/env"

/** Every page waits for these, so a backend that hangs is given up sooner than one that only serves a part */
const CONTENT_TIMEOUT_MS = 5_000
const FILE_TIMEOUT_MS = 10_000

// Medusa refuses everything under /store without it, files too
const KEY = { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY }

/** Asks the backend for the shop's content, from this server */
export const callForContent = (path: string): Promise<Response> =>
  fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store${path}`, {
    headers: KEY,
    signal: AbortSignal.timeout(CONTENT_TIMEOUT_MS),
    cache: "no-store",
  })

/** An uploaded picture. Only the wait for an answer is limited; `left` ends it when nobody is waiting any more */
export async function callForFile(name: string, left: AbortSignal): Promise<Response> {
  const late = new AbortController()
  const timer = setTimeout(() => late.abort(), FILE_TIMEOUT_MS)
  try {
    return await fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/site-files/${name}`, { headers: KEY, signal: AbortSignal.any([left, late.signal]), cache: "no-store" })
  } finally {
    clearTimeout(timer)
  }
}
