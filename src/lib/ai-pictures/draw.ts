import { friendlyError } from "@/lib/errors"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { fetchPicture, fetchPictureJob, isGone, PictureRefusal, startPictures, type PictureJob } from "./api"
import { personToken } from "./person"
import { readLast, readUnanswered, saveLast, saveUnanswered, visitorId, type Unanswered } from "./memory"

const ASK_EVERY_MS = 2_000
/** The server gives up a little earlier and says so itself */
const PATIENCE_MS = 6 * 60_000

/** With these the server answers before it has looked the key up, so it says nothing about an earlier try */
const UNSEEN = [403, 503]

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

/**
 * Goes back to the request before one that came to nothing. Another tab may have drawn something newer, which
 * stays. True when there is now something to look for that is not on screen
 */
function goBack(id: string): boolean {
  const last = readLast()
  if (last?.id === id) saveLast(last.before ?? null)
  return readLast() !== null && getState().pictures.length === 0
}

async function follow(job: PictureJob, prompt: string): Promise<boolean> {
  try {
    const end = await ended(job)
    if (end.status === "failed") {
      return fail(new Error(end.message ?? ""), goBack(job.id))
    }
    if (end.pictures === 0) throw new PictureRefusal(GONE, 404)
    return show(await Promise.all(Array.from({ length: end.pictures }, (_, i) => fetchPicture(job.id, i))), prompt)
  } catch (e) {
    return fail(e, isGone(e) ? goBack(job.id) : true)
  }
}

const begin = (asked: string) => setState({ phase: "drawing", asked, message: null, lost: false })

function remember(request: Unanswered | null): void {
  unanswered = request
  saveUnanswered(request)
}

/** Draws what is in the text field. True once there are pictures to choose from */
export async function drawPictures(cloth: "light" | "dark"): Promise<boolean> {
  const prompt = getState().prompt.trim()
  if (getState().phase === "drawing" || !prompt) return false
  begin(prompt)
  const sent = unanswered ?? readUnanswered()
  const request = sent?.prompt === prompt ? sent : { key: crypto.randomUUID(), prompt, at: Date.now() }
  const { offer } = getState()
  let bot_token: string | undefined
  try {
    if (offer?.botCheck) bot_token = await personToken(offer.botCheck, (ticking) => setState({ ticking }))
  } catch (e) {
    return fail(e, false)
  }
  // Before it is sent: the page may be closed while the answer is on its way
  remember(request)
  let job: PictureJob
  try {
    job = await startPictures({ request_key: request.key, visitor: visitorId(), prompt, cloth, bot_token })
  } catch (e) {
    // One with another description may still have been drawn: its key is the way to it
    if (e instanceof PictureRefusal) remember(sent?.prompt === prompt && !UNSEEN.includes(e.status) ? null : sent)
    return fail(e, false)
  }
  const last = readLast()
  // A repeated request can bring the job that is already the newest
  const before = last?.id === job.id ? last.before : last && { id: last.id, prompt: last.prompt, at: last.at }
  saveLast({ id: job.id, prompt, at: Date.now(), before })
  remember(null)
  return follow(job, prompt)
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
    return await follow(await fetchPictureJob(last.id), last.prompt)
  } catch (e) {
    if (!isGone(e)) return fail(e, true)
    // Cleared by the server in the meantime, which is nobody's fault
    const more = goBack(last.id)
    setState({ phase: "idle" })
    return more ? findPictures() : false
  }
}
