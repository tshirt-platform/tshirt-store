import { env } from "@/lib/env"

const TIMEOUT_MS = 30_000

/** Asks the render service, which only this server can reach */
export function callRenderService(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${env.RENDER_SERVICE_URL}${path}`, {
    ...init,
    headers: env.RENDER_API_KEY ? { "X-Api-Key": env.RENDER_API_KEY } : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
}
