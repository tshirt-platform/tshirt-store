export const prefersStillness = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches

/** Runs `draw` with an eased 0..1 for `ms`; at once for visitors who asked for less motion. Returns a stop */
export function tween(ms: number, draw: (t: number) => void): () => void {
  if (prefersStillness()) {
    draw(1)
    return () => {}
  }
  let frame = 0
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / ms))
    draw(1 - (1 - t) ** 3)
    if (t < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
  return () => cancelAnimationFrame(frame)
}
