import { env } from "@/lib/env"
import { BackendError } from "@/lib/errors"
import { readRefusal } from "@/lib/refusals"

interface Ask {
  method?: "GET" | "POST" | "PUT" | "DELETE"
  body?: object
  timeout?: number
}

/**
 * Asks a route of our own backend, or one of Medusa's whose refusals matter: the SDK keeps only the message of a
 * refusal and drops its code, and the code is what finds our text for it. Throws a BackendError.
 */
export async function askStore<T>(path: string, { method = "GET", body, timeout }: Ask = {}): Promise<Partial<T>> {
  const res = await fetch(`${env.NEXT_PUBLIC_MEDUSA_URL}/store${path}`, {
    method,
    headers: { ...(body && { "Content-Type": "application/json" }), "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY },
    cache: "no-store",
    ...(body && { body: JSON.stringify(body) }),
    ...(timeout && { signal: AbortSignal.timeout(timeout) }),
  })
  const answer: unknown = await res.json().catch(() => ({}))
  // A fault of the server is not written for customers
  if (!res.ok) throw new BackendError(res.status, res.status < 500 ? readRefusal(answer) : {})
  return (answer ?? {}) as Partial<T>
}
