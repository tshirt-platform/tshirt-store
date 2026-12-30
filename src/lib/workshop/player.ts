import type { Gaze } from "./acting"
import { createWorkshop, type Outfit } from "./scene"
import { END, ENTER, HOLD } from "./timeline"

export interface Player {
  wear(outfit: Outfit): void
  /** Which step to show; `leaving` lets the scooter drive off */
  goTo(step: number, leaving: boolean): void
  destroy(): void
}

export interface Scene {
  /** The step in the picture, which can be behind the one scrolled to */
  step: number
  /** Machines are sliding by on the left, where the caption stands on a wide screen */
  passing: boolean
}

const LAST = HOLD.length - 1
const stepAt = (t: number): number => {
  const i = HOLD.findIndex((end) => t <= end + 0.02)
  return i < 0 ? LAST : i
}

const PASSING = [[1.02, 2.65], [4.3, 5.5], [8.7, 9.75], [10.2, 11.3], [12.9, 13.8], [16.05, 17.1]]
const within = (t: number, spans: number[][]): boolean => spans.some(([from, to]) => t >= from && t < to)

/** Scene seconds per second: walking is a little slower than working */
const WALKS = [[0, 0.95], [1.6, 2.6], [4.45, 5.4], [8.75, 9.6], [13, 13.7], [16.2, 17]]
function pace(t: number): number {
  if (within(t, WALKS)) return 0.5
  return t < 1.6 ? 0.6 : 0.66
}

/**
 * Scrolling picks the step and the clock plays it, so a fast scroll never fast-forwards the scene.
 * A jump of more than one step, or back, is a cut: `cut` covers the picture, runs its argument, uncovers it.
 */
export async function playWorkshop(
  holder: HTMLElement,
  on: { ground: (color: string) => void; scene: (scene: Scene) => void; cut: (change: () => void) => void }
): Promise<Player> {
  const workshop = await createWorkshop(holder)
  const mouse: Gaze = { x: 0, y: 0 }
  const gaze: Gaze = { x: 0, y: 0 }
  let [t, step, leaving, cutting] = [0, 0, false, false]
  let [frame, last] = [0, 0]
  let shown: Scene = { step: 0, passing: false }

  function tick(ms: number): void {
    const dt = Math.min(0.05, (ms - last) / 1000)
    last = ms
    if (!cutting) {
      const goal = step === LAST && leaving ? END : HOLD[step]
      const at = stepAt(t)
      if (step > at + 1 || t > goal + 0.3) {
        cutting = true
        on.cut(() => {
          t = ENTER[step]
          cutting = false
        })
      } else t = Math.max(t, Math.min(goal, t + dt * pace(t) * (step > at ? 1.35 : 1)))
    }
    const follow = Math.min(1, dt * 4)
    gaze.x += (mouse.x - gaze.x) * follow
    gaze.y += (mouse.y - gaze.y) * follow
    const scene: Scene = { step: stepAt(t), passing: within(t, PASSING) }
    if (scene.step !== shown.step || scene.passing !== shown.passing) on.scene((shown = scene))
    on.ground(workshop.draw(t, ms / 1000, gaze))
    frame = requestAnimationFrame(tick)
  }

  const seen = new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame)
    if (!entries[entries.length - 1].isIntersecting) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }, { rootMargin: "80px" })
  seen.observe(holder)

  const look = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return
    const r = holder.getBoundingClientRect()
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1
    mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1
  }
  holder.addEventListener("pointermove", look)

  return {
    wear: workshop.wear,
    goTo(next, isLeaving) {
      step = next
      leaving = isLeaving
    },
    destroy() {
      seen.disconnect()
      cancelAnimationFrame(frame)
      holder.removeEventListener("pointermove", look)
      workshop.destroy()
    },
  }
}
