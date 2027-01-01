/** Cloudflare Turnstile: tells people from programs, mostly without asking them anything */
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
/** Long enough for someone who has to tick a box */
const PATIENCE_MS = 90_000
const TROUBLE = "Chưa kiểm tra được bạn không phải là máy. Hãy tắt trình chặn quảng cáo nếu có, rồi bấm lại."

interface Turnstile {
  render: (box: HTMLElement, options: Record<string, unknown>) => string | undefined
  remove: (id: string) => void
}
const turnstile = () => (window as Window & { turnstile?: Turnstile }).turnstile

let loading: Promise<Turnstile> | null = null

function load(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((done, failed) => {
    const script = document.createElement("script")
    script.src = SCRIPT
    script.async = true
    script.onload = () => {
      const api = turnstile()
      if (api) done(api)
      else failed(new Error(TROUBLE))
    }
    script.onerror = () => {
      script.remove()
      failed(new Error(TROUBLE))
    }
    document.head.append(script)
  }).catch((e: unknown) => {
    loading = null // the next click tries again
    throw e
  })
  return loading
}

/** Where a box to tick would appear; null while the panel is closed */
let place: HTMLElement | null = null
export function setPersonCheckPlace(box: HTMLElement | null): void {
  place = box
}

/** A word from Cloudflare for one request. Every one works once only. `onAsk` tells when the customer has to tick a box */
export async function personToken(siteKey: string, onAsk: (asking: boolean) => void): Promise<string> {
  const api = await load()
  if (!place) throw new Error("Hãy mở lại bảng Vẽ AI rồi bấm Vẽ ảnh.")
  const box = document.createElement("div")
  place.append(box)
  let id: string | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await new Promise<string>((done, failed) => {
      const fail = () => failed(new Error(TROUBLE))
      timer = setTimeout(fail, PATIENCE_MS)
      id = api.render(box, {
        sitekey: siteKey,
        appearance: "interaction-only",
        size: "flexible",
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
    })
  } finally {
    onAsk(false)
    clearTimeout(timer)
    if (id) api.remove(id)
    box.remove()
  }
}
