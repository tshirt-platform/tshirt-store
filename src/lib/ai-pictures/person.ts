/** Cloudflare Turnstile: tells people from programs, mostly without asking them anything */
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
/** Long enough for someone who has to tick a box */
const PATIENCE_MS = 90_000
/** For Cloudflare's script, which some networks swallow without an answer */
const LOADING_MS = 20_000
const TROUBLE = "Chưa kiểm tra được bạn không phải là máy. Hãy tắt trình chặn quảng cáo nếu có, rồi bấm lại."

interface Turnstile {
  render: (box: HTMLElement, options: Record<string, unknown>) => string | undefined
  remove: (id: string) => void
}
const turnstile = () => (window as Window & { turnstile?: Turnstile }).turnstile

let loading: Promise<Turnstile> | null = null
let tries = 0
/** Ends the loading that is waited for now, whichever script arrives: one given up before may still come */
let arrived: (() => void) | null = null

function load(): Promise<Turnstile> {
  const here = turnstile()
  if (here) return Promise.resolve(here)
  loading ??= new Promise<Turnstile>((done, failed) => {
    const script = document.createElement("script")
    const fail = () => {
      clearTimeout(timer)
      script.remove()
      failed(new Error(TROUBLE))
    }
    const timer = setTimeout(fail, LOADING_MS)
    arrived = () => {
      const api = turnstile()
      if (!api) return fail()
      clearTimeout(timer)
      done(api)
    }
    // The browser would join a second request for the same address to the one that hangs
    script.src = tries === 0 ? SCRIPT : `${SCRIPT}&again=${tries}`
    tries++
    script.async = true
    script.onload = () => arrived?.()
    script.onerror = fail
    document.head.append(script)
  }).finally(() => {
    loading = null // the next click tries again, or finds it on the page
    arrived = null
  })
  return loading
}

const CLOSED = "Trang thiết kế đã đóng khi đang kiểm tra. Hãy bấm Vẽ ảnh lại."

/** Where a box to tick would appear; null while there is no editor */
let place: HTMLElement | null = null
/** Ends the check that is running: without its place Cloudflare never answers */
let giveUp: (() => void) | null = null
export function setPersonCheckPlace(box: HTMLElement | null): void {
  place = box
  if (!box) giveUp?.()
}

/** A word from Cloudflare for one request. Every one works once only. `onAsk` tells when the customer has to tick a box */
export async function personToken(siteKey: string, onAsk: (asking: boolean) => void): Promise<string> {
  const into = place
  if (!into) throw new Error(CLOSED)
  const box = document.createElement("div")
  into.append(box)
  let api: Turnstile | undefined
  let id: string | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let over = false
  try {
    return await new Promise<string>((done, failed) => {
      const fail = () => failed(new Error(TROUBLE))
      giveUp = () => failed(new Error(CLOSED))
      load().then((loaded) => {
        if (over) return
        timer = setTimeout(fail, PATIENCE_MS)
        api = loaded
        id = api.render(box, {
          sitekey: siteKey,
          appearance: "interaction-only",
          size: "normal",
          language: "vi",
          callback: done,
          "before-interactive-callback": () => onAsk(true),
          "error-callback": () => {
            fail()
            return true // handled: it would be written to the console otherwise
          },
          "unsupported-callback": fail,
        })
        if (!id) fail()
      }).catch(failed)
    })
  } finally {
    over = true
    giveUp = null
    onAsk(false)
    clearTimeout(timer)
    if (id) api?.remove(id)
    box.remove()
  }
}
