import { friendlyError } from "@/lib/errors"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { fetchPicture, fetchPictureJob, isGone, PictureRefusal, startPictures, type PictureJob } from "./api"
import { readLast, readUnanswered, saveLast, saveUnanswered, visitorId, type LastPictures, type Unanswered } from "./memory"

const ASK_EVERY_MS = 2_000
/** The server gives up a little earlier and says so itself */
const PATIENCE_MS = 6 * 60_000

const GONE = "Ảnh này không còn nữa. Hãy vẽ lại."
const CUT_OFF = "Lần trước bị ngắt giữa chừng. Bấm Vẽ ảnh để làm tiếp, không tính thêm lượt nếu ảnh đã vẽ."

/** Kept here too, for a browser that blocks storage */
let unanswered: Unanswered | null = null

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
      if ((e instanceof PictureRefusal && e.status !== 429) || Date.now() > until) throw e
    }
    if (now.status === "running" && Date.now() > until) throw new Error("Ảnh vẽ lâu hơn bình thường. Hãy bấm để xem lại.")
  }
  return now
}

/** Only now do the pictures of before go: each holds several megabytes */
function show(blobs: Blob[], drawnFrom: string): true {
  for (const p of getState().pictures) URL.revokeObjectURL(p.url)
  const pictures = blobs.map((blob) => ({ blob, url: URL.createObjectURL(blob) }))
  setState({ phase: "done", message: null, lost: false, drawnFrom, pictures })
  return true
}

/** `before` is what to go back to when this one comes to nothing */
async function follow(job: PictureJob, prompt: string, before: LastPictures | null): Promise<boolean> {
  try {
    const end = await ended(job)
    if (end.status === "failed") {
      saveLast(before)
      return fail(new Error(end.message ?? ""), false)
    }
    if (end.pictures === 0) throw new PictureRefusal(GONE, 404)
    return show(await Promise.all(Array.from({ length: end.pictures }, (_, i) => fetchPicture(job.id, i))), prompt)
  } catch (e) {
    if (isGone(e)) saveLast(before)
    return fail(e, !isGone(e))
  }
}

const begin = (asked: string) => setState({ phase: "drawing", asked, message: null, lost: false })

/** Draws what is in the text field. True once there are pictures to choose from */
export async function drawPictures(cloth: "light" | "dark"): Promise<boolean> {
  const prompt = getState().prompt.trim()
  if (getState().phase === "drawing" || !prompt) return false
  begin(prompt)
  const sent = unanswered ?? readUnanswered()
  unanswered = sent?.prompt === prompt ? sent : { key: crypto.randomUUID(), prompt, at: Date.now() }
  // Before it is sent: the page may be closed while the answer is on its way
  saveUnanswered(unanswered)
  let job: PictureJob
  try {
    job = await startPictures({ request_key: unanswered.key, visitor: visitorId(), prompt, cloth })
  } catch (e) {
    if (e instanceof PictureRefusal) answered()
    return fail(e, false)
  }
  const before = readLast()
  saveLast({ id: job.id, prompt, at: Date.now() })
  answered()
  return follow(job, prompt, before)
}

function answered(): void {
  unanswered = null
  saveUnanswered(null)
}

/** Goes back to the newest request, after a reload or a line that broke off. Draws nothing new */
export async function findPictures(): Promise<boolean> {
  if (getState().phase === "drawing") return false
  const sent = unanswered ?? readUnanswered()
  if (sent && !getState().lost) {
    // The customer decides: it may never have reached the server, and would then be drawn now
    if (!getState().prompt) setState({ prompt: sent.prompt })
    return fail(new Error(CUT_OFF), readLast() !== null)
  }
  const last = readLast()
  if (!last) return false
  begin(last.prompt)
  if (!getState().prompt) setState({ prompt: last.prompt })
  try {
    return await follow(await fetchPictureJob(last.id), last.prompt, null)
  } catch (e) {
    if (!isGone(e)) return fail(e, true)
    // Cleared by the server in the meantime, which is nobody's fault
    saveLast(null)
    setState({ phase: "idle" })
    return false
  }
}
