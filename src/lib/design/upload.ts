import type { DesignSide } from "@tshirt-platform/shared"
import { SceneBroken } from "@/lib/canvas/scene-broken"
import { env } from "@/lib/env"
import { BackendError, ShownError } from "@/lib/errors"
import { readRefusal, refusalText } from "@/lib/refusals"
import { t } from "@/lib/texts"
import { embedSceneImages, restoreSceneImages } from "./scene-images"

export type DesignFileKind = "png" | "json" | "jpg"

const CONTENT_TYPES: Record<DesignFileKind, string> = {
  png: "image/png",
  json: "application/json",
  jpg: "image/jpeg",
}

export function newDesignId(): string {
  return crypto.randomUUID()
}

const headers = () => ({ "x-publishable-api-key": env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY })

const designFileUrl = (designId: string, side: DesignSide, kind: DesignFileKind) =>
  `${env.NEXT_PUBLIC_MEDUSA_URL}/store/designs/${encodeURIComponent(designId)}/${side}/${kind}`

/**
 * Sends one design file to the backend, which validates it and puts it in the bucket.
 * The storefront never holds storage credentials. Returns the URL the file is served from.
 */
export async function uploadDesignFile(
  blob: Blob,
  request: { designId: string; side: DesignSide; kind: DesignFileKind }
): Promise<string> {
  const res = await fetch(designFileUrl(request.designId, request.side, request.kind), {
    method: "PUT",
    headers: { ...headers(), "Content-Type": CONTENT_TYPES[request.kind] },
    body: blob,
  })
  if (!res.ok) {
    const refusal = readRefusal(await res.json().catch(() => null))
    if (refusalText(refusal)) throw new BackendError(res.status, refusal)
    throw new ShownError(refusal.message ? t("save.refused", { reason: refusal.message }) : t("save.status", { status: res.status }))
  }
  const { url } = (await res.json()) as { url?: string }
  if (!url) throw new ShownError(t("save.noAddress"))
  return url
}

/** Stores an editor scene together with the pictures the customer added to it */
export async function uploadDesignScene(json: string, request: { designId: string; side: DesignSide }): Promise<string> {
  const scene = await embedSceneImages(json)
  return uploadDesignFile(new Blob([scene], { type: "application/json" }), { ...request, kind: "json" })
}

const SCENE_URL = /\/designs\/([A-Za-z0-9-]{8,64})\/(front|back)\.json$/

export class SceneUnavailable extends BackendError {
  override name = "SceneUnavailable"
}

/**
 * Loads a saved editor scene through the backend, so the bucket needs no CORS rules.
 * A scene URL that is not one of ours is fetched as it is.
 */
export async function fetchDesignScene(jsonUrl: string): Promise<string> {
  const match = SCENE_URL.exec(new URL(jsonUrl, "http://placeholder.invalid").pathname)
  const res = match
    ? await fetch(designFileUrl(match[1], match[2] as DesignSide, "json"), { headers: headers() })
    : await fetch(jsonUrl)
  if (!res.ok) throw new SceneUnavailable(res.status, readRefusal(await res.json().catch(() => null)))
  const text = await res.text()
  try {
    return restoreSceneImages(text)
  } catch (cause) {
    throw new SceneBroken({ cause })
  }
}
