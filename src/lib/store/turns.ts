/** Work on one canvas, one piece after the other: a scene takes a moment to load, and two at once would mix */
export interface Turns {
  /** Something is being drawn, or waits to be */
  busy: () => boolean
  /**
   * Runs this when its turn comes; `missed` answers instead once the canvas is gone. Calling it off ends the
   * wait at once. Work under way ends by itself, as it may have something to put back.
   */
  take: <T>(run: () => Promise<T>, missed: () => T, signal?: AbortSignal) => Promise<T>
  /** The canvas is gone. Whatever hangs on it holds up nobody after */
  close: () => void
}

export function createTurns(onFree: () => void): Turns {
  let last: Promise<unknown> = Promise.resolve()
  let waiting = 0
  let closed = false
  return {
    busy: () => waiting > 0,
    close: () => void (closed = true),
    take: <T>(run: () => Promise<T>, missed: () => T, signal?: AbortSignal) => {
      waiting++
      let begun = false
      const task = last
        .then(() => {
          if (closed) return missed()
          signal?.throwIfAborted()
          begun = true
          return run()
        })
        .finally(() => {
          waiting--
          if (!closed) onFree()
        })
      last = task.catch(() => undefined)
      if (!signal) return task
      return new Promise<T>((resolve, reject) => {
        const stop = () => begun || reject(signal.reason as Error)
        if (signal.aborted) stop()
        signal.addEventListener("abort", stop, { once: true })
        task.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop))
      })
    },
  }
}
