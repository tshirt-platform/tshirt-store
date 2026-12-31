import { within } from "@/lib/abort"

const PATIENCE_MS = 8_000

/**
 * Loads the page again. A file of code or a font that failed to arrive is never asked for a second time by the
 * page that wanted it, so this is the only try that always counts. Without a network it would end on the
 * browser's own error page, so the server is asked first: false when it does not answer.
 */
export async function reloadPage(): Promise<boolean> {
  try {
    await within(fetch(window.location.href, { method: "HEAD", cache: "no-store" }), PATIENCE_MS, "No answer")
  } catch {
    return false
  }
  window.location.reload()
  return true
}
