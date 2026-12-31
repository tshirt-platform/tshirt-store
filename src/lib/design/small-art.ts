import sharp from "sharp"

const WIDTH = 700
/** A print file at 300 DPI is some 24 megapixels */
const MAX_PIXELS = 60_000_000
/** The backend takes no larger print file */
const MAX_BYTES = 80 * 1024 * 1024
/** Shrinking one takes seconds and up to a few hundred MB, so few run at once and the rest wait or are refused */
const [AT_ONCE, MAX_WAITING, KEPT] = [2, 20, 100]

export class ArtError extends Error {
  constructor(readonly status: 404 | 502 | 503) {
    super(`design art: ${status}`)
  }
}

const kept = new Map<string, Promise<Buffer>>()
const waiting: (() => void)[] = []
let running = 0

async function inTurn<T>(job: () => Promise<T>): Promise<T> {
  if (running >= AT_ONCE) {
    if (waiting.length >= MAX_WAITING) throw new ArtError(503)
    // Whoever finishes hands its place over, so `running` stays as it is
    await new Promise<void>((go) => waiting.push(go))
  } else running += 1
  try {
    return await job()
  } finally {
    const next = waiting.shift()
    if (next) next()
    else running -= 1
  }
}

async function shrink(load: () => Promise<Response>): Promise<Buffer> {
  const res = await load()
  if (!res.ok) throw new ArtError(res.status === 404 ? 404 : 502)
  if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) throw new ArtError(502)
  return sharp(Buffer.from(await res.arrayBuffer()), { limitInputPixels: MAX_PIXELS })
    .resize({ width: WIDTH, withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer()
}

/** A small copy of a print file. A saved design never changes, so the copy is made once and kept for a while */
export function smallArt(key: string, load: () => Promise<Response>): Promise<Buffer> {
  const known = kept.get(key)
  if (known) return known
  const made = inTurn(() => shrink(load))
  kept.set(key, made)
  made.catch(() => kept.delete(key))
  if (kept.size > KEPT) kept.delete(kept.keys().next().value ?? "")
  return made
}
