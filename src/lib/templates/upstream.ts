import { env } from "@/lib/env"

const TIMEOUT_MS = 10_000

/** Asks the backend for templates or their pictures, from this server */
export function callTemplates(path: string): Promise<Response> {
  return fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store/design-templates${path}`, {
    headers: { "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  })
}
