import { ShownError } from "@/lib/errors"
import { InternalError } from "@/lib/internal-error"
import { t } from "@/lib/texts"
import { blobToDataUrl, dataUrlToBlob, shrinkImage, type EncodedImage } from "./image-codec"

/** The backend refuses scenes over 5 MB; the gap leaves room for multi-byte text */
export const MAX_SCENE_BYTES = 5 * 1024 * 1024 - 64 * 1024

const REF = "embedded:"

type SceneNode = Record<string, unknown>
type Shrink = (url: string, type: string, maxBytes: number) => Promise<EncodedImage | null>

/** Every object in the scene, including those inside groups */
function nodesOf(scene: SceneNode): SceneNode[] {
  const objects = Array.isArray(scene.objects) ? (scene.objects as SceneNode[]) : []
  return objects.flatMap((o) => [o, ...nodesOf(o)])
}

const srcOf = (node: SceneNode) => (typeof node.src === "string" ? node.src : "")
const num = (v: unknown, fallback: number) => (typeof v === "number" ? v : fallback)

/** Fewer pixels in the file means a larger scale on the object, so it keeps its place and size */
function resizeNode(node: SceneNode, { scaleX, scaleY }: EncodedImage): void {
  if (scaleX === 1 && scaleY === 1) return
  node.width = num(node.width, 0) * scaleX
  node.height = num(node.height, 0) * scaleY
  node.cropX = num(node.cropX, 0) * scaleX
  node.cropY = num(node.cropY, 0) * scaleY
  node.scaleX = num(node.scaleX, 1) / scaleX
  node.scaleY = num(node.scaleY, 1) / scaleY
}

/**
 * Uploaded pictures live behind blob: URLs that die with the page. Before a scene is stored,
 * each picture is written into it once, however many objects use it. Originals are kept while
 * they fit; only then are the largest ones re-encoded.
 */
export async function embedSceneImages(
  json: string,
  maxBytes: number = MAX_SCENE_BYTES,
  shrink: Shrink = shrinkImage
): Promise<string> {
  const scene = JSON.parse(json) as SceneNode
  const nodes = nodesOf(scene).filter((n) => srcOf(n).startsWith("blob:"))
  if (nodes.length === 0) return json

  const urls = [...new Set(nodes.map(srcOf))]
  const originals = await Promise.all(
    urls.map(async (url) => ({ url, blob: await (await fetch(url)).blob() }))
  )
  // Smallest first: what a small picture leaves unused goes to the larger ones
  originals.sort((a, b) => a.blob.size - b.blob.size)

  const images: Record<string, string> = {}
  // Base64 turns 3 bytes into 4; each entry also needs its key and data URL prefix
  let room = Math.floor(((maxBytes - new Blob([json]).size - 100 * urls.length) * 3) / 4)

  for (const [i, { url, blob }] of originals.entries()) {
    const share = Math.floor(room / (originals.length - i))
    const image = blob.size <= share ? { blob, scaleX: 1, scaleY: 1 } : await shrink(url, blob.type, share)
    if (!image) throw new ShownError(t("save.tooLarge"))

    room -= image.blob.size
    images[String(i)] = await blobToDataUrl(image.blob)
    for (const node of nodes.filter((n) => srcOf(n) === url)) {
      node.src = `${REF}${i}`
      resizeNode(node, image)
    }
  }
  return JSON.stringify({ ...scene, images })
}

/**
 * The reverse, for the editor: pictures go back behind blob: URLs, so undo snapshots stay small.
 * A scene without embedded pictures is returned as it is.
 */
export function restoreSceneImages(json: string): string {
  const { images, ...scene } = JSON.parse(json) as SceneNode & { images?: Record<string, string> }
  if (!images) return json

  const urls = new Map<string, string>()
  for (const node of nodesOf(scene)) {
    const src = srcOf(node)
    if (!src.startsWith(REF)) continue
    const dataUrl = images[src.slice(REF.length)]
    if (!dataUrl) throw new InternalError("The scene lacks one of its pictures")
    if (!urls.has(src)) urls.set(src, URL.createObjectURL(dataUrlToBlob(dataUrl)))
    node.src = urls.get(src)
  }
  return JSON.stringify(scene)
}
