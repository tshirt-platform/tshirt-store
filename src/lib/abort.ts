/** The result of some work, or the end of the wait for it. Work that hangs must not hold up whoever turned away from it */
export function until<T>(work: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return work
  return new Promise((resolve, reject) => {
    const stop = () => reject(signal.reason as Error)
    if (signal.aborted) return stop()
    signal.addEventListener("abort", stop, { once: true })
    work.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop))
  })
}

/** Rejects when the work takes longer than this */
export function within<T>(work: Promise<T>, ms: number, why: string | Error): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(typeof why === "string" ? new Error(why) : why), ms)
    work.then(resolve, reject).finally(() => clearTimeout(timer))
  })
}
