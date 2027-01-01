import { friendlyError } from "@/lib/errors"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { fetchPicture, fetchPictureJob, PictureRefusal, startPictures, type PictureJob } from "./api"
import { readLast, saveLast, visitorId } from "./memory"

const ASK_EVERY_MS = 2_000
/** The server gives up a little earlier and says so itself */
const PATIENCE_MS = 6 * 60_000

/** A request whose answer never came. Sent again with the same key, it is not drawn or counted twice */
let unanswered: { key: string; prompt: string } | null = null
/** The job that is being waited for */
let current: string | null = null

const { setState, getState } = useAiPictures
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

function fail(e: unknown, lost: boolean): false {
  setState({ phase: "failed", message: friendlyError(e, "Chưa tạo được ảnh. Hãy thử lại."), lost })
  return false
}

/** Asks until the job has ended. A line that breaks off for a moment does not end the waiting */
async function ended(job: PictureJob): Promise<PictureJob> {
  const until = Date.now() + PATIENCE_MS
  let now = job
  while (now.status === "running") {
    await wait(ASK_EVERY_MS)
    try {
      now = await fetchPictureJob(job.id)
    } catch (e) {
      if (e instanceof PictureRefusal || Date.now() > until) throw e
    }
    if (now.status === "running" && Date.now() > until) throw new Error("Ảnh vẽ lâu hơn bình thường. Hãy bấm để xem lại.")
  }
  return now
}

async function follow(job: PictureJob): Promise<boolean> {
  current = job.id
  try {
    const end = await ended(job)
    if (end.status === "failed") {
      saveLast(null)
      return fail(new Error(end.message ?? ""), false)
    }
    const blobs = await Promise.all(Array.from({ length: end.pictures }, (_, i) => fetchPicture(job.id, i)))
    setState({ phase: "done", message: null, pictures: blobs.map((blob) => ({ blob, url: URL.createObjectURL(blob) })) })
    return true
  } catch (e) {
    const gone = e instanceof PictureRefusal
    if (gone) saveLast(null)
    return fail(e, !gone)
  } finally {
    current = null
  }
}

/** Forgets the pictures on screen: each holds several megabytes */
function clear(drawnFrom: string): void {
  for (const p of getState().pictures) URL.revokeObjectURL(p.url)
  setState({ phase: "drawing", drawnFrom, pictures: [], message: null, lost: false })
}

/** Draws what is in the text field. True once there are pictures to choose from */
export async function drawPictures(cloth: "light" | "dark"): Promise<boolean> {
  const prompt = getState().prompt.trim()
  if (getState().phase === "drawing" || !prompt) return false
  clear(prompt)
  if (unanswered?.prompt !== prompt) unanswered = { key: crypto.randomUUID(), prompt }
  let job: PictureJob
  try {
    job = await startPictures({ request_key: unanswered.key, visitor: visitorId(), prompt, cloth })
  } catch (e) {
    if (e instanceof PictureRefusal) unanswered = null
    return fail(e, false)
  }
  unanswered = null
  saveLast({ id: job.id, prompt, at: Date.now() })
  return follow(job)
}

/** Goes back to the newest request, after a reload or a line that broke off. Draws nothing new */
export async function findPictures(): Promise<boolean> {
  const last = readLast()
  if (!last || current || getState().phase === "drawing") return false
  clear(last.prompt)
  if (!getState().prompt) setState({ prompt: last.prompt })
  try {
    return await follow(await fetchPictureJob(last.id))
  } catch (e) {
    if (!(e instanceof PictureRefusal)) return fail(e, true)
    // Cleared by the server in the meantime, which is nobody's fault
    saveLast(null)
    setState({ phase: "idle", drawnFrom: "" })
    return false
  }
}
