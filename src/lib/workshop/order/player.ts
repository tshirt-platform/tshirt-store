import type { Gaze } from "../acting"
import type { Shot } from "../camera"
import { holdInShop, shotFor, type View } from "./plan"
import { createOrderScene, type OrderedShirt } from "./scene"

export interface OrderPlayer {
  wear(shirts: OrderedShirt[]): void
  show(view: View): void
  /** Holds everyone still; the camera can still be moved */
  pause(on: boolean): void
  destroy(): void
}

/** Pixels before a press counts as a drag, and how far the camera goes per pixel */
const SLACK = 6
const PULL = 0.0085

/** Runs the scene while it can be seen. In the shop the camera glides from post to post, or follows a drag */
export async function playOrder(holder: HTMLElement, first: View, cut: (change: () => void) => void): Promise<OrderPlayer> {
  const scene = await createOrderScene(holder)
  let view = first
  let shown = first
  let [since, seconds, last, frame] = [0, 0, 0, 0]
  // The visit starts at the first machine and walks up to the one that matters
  let shot: Shot = { x: first.place === "shop" ? 0.28 : 0, closer: 0, higher: 0 }
  let paused = false
  let dragged: number | null = null
  let press: { id: number; x: number; from: number; moving: boolean } | null = null
  const mouse: Gaze = { x: 0, y: 0 }
  const gaze: Gaze = { x: 0, y: 0 }
  scene.show(first)

  function tick(ms: number): void {
    const dt = Math.min(0.05, (ms - last) / 1000)
    last = ms
    if (!paused) {
      seconds += dt
      since += dt
    }
    const goal = dragged === null ? shotFor(shown, since) : { ...shotFor(shown, since), x: dragged }
    const near = 1 - Math.exp(-dt * (press?.moving ? 12 : 1.9))
    const slow = 1 - Math.exp(-dt * 1.9)
    shot = { x: shot.x + (goal.x - shot.x) * near, closer: shot.closer + (goal.closer - shot.closer) * slow, higher: shot.higher + (goal.higher - shot.higher) * slow }
    const follow = Math.min(1, dt * 4)
    gaze.x += (mouse.x - gaze.x) * follow
    gaze.y += (mouse.y - gaze.y) * follow
    scene.draw(seconds, shot, gaze)
    frame = requestAnimationFrame(tick)
  }

  const seen = new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame)
    if (!entries[entries.length - 1].isIntersecting) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }, { rootMargin: "80px" })
  seen.observe(holder)

  const down = (e: PointerEvent) => {
    if (shown.place === "shop" && e.button === 0) press = { id: e.pointerId, x: e.clientX, from: shot.x, moving: false }
  }
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse") {
      const r = holder.getBoundingClientRect()
      mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1
      mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1
    }
    // The button was let go outside, before the press had become a drag
    if (e.buttons === 0) press = null
    if (!press || press.id !== e.pointerId) return
    const by = e.clientX - press.x
    if (!press.moving && Math.abs(by) < SLACK) return
    if (!press.moving) holder.setPointerCapture(e.pointerId)
    press.moving = true
    dragged = holdInShop(press.from - by * PULL)
  }
  const up = () => (press = null)
  const leave = () => ((mouse.x = 0), (mouse.y = 0))
  holder.addEventListener("pointerdown", down)
  holder.addEventListener("pointermove", move)
  holder.addEventListener("pointerup", up)
  holder.addEventListener("pointercancel", up)
  holder.addEventListener("pointerleave", leave)

  return {
    wear: scene.wear,
    pause: (on) => void (paused = on),
    show(next) {
      const from = view.place
      view = next
      const change = () => {
        // Another choice may have been made while the picture was covered
        if (view !== next) return
        shown = next
        since = 0
        dragged = null
        scene.show(next)
        if (from !== next.place && next.place === "shop") shot = shotFor(next, 0)
      }
      if (from === next.place) change()
      else cut(change)
    },
    destroy() {
      seen.disconnect()
      cancelAnimationFrame(frame)
      holder.removeEventListener("pointerdown", down)
      holder.removeEventListener("pointermove", move)
      holder.removeEventListener("pointerup", up)
      holder.removeEventListener("pointercancel", up)
      holder.removeEventListener("pointerleave", leave)
      scene.destroy()
    },
  }
}
