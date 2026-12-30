"use client"

import { useEffect, useRef, useState, type RefObject } from "react"
import { useHomeShirt } from "@/lib/store/home-shirt.store"
import type { Player, Scene } from "@/lib/workshop/player"

export const STEP_COUNT = 6
/** The last step gets a little more room, for the scooter to drive off */
const SPAN = STEP_COUNT + 0.3

export type WorkshopState = "waiting" | "playing" | "unavailable"

const hasWebGL2 = (): boolean => {
  const gl = document.createElement("canvas").getContext("webgl2")
  gl?.getExtension("WEBGL_lose_context")?.loseContext()
  return gl !== null
}

interface Refs {
  /** The tall section that is scrolled through */
  track: RefObject<HTMLElement | null>
  /** The part that stays in view */
  stage: RefObject<HTMLDivElement | null>
  holder: RefObject<HTMLDivElement | null>
  wipe: RefObject<HTMLDivElement | null>
}

/** Loads the 3D scene once the visitor comes near it, and turns scrolling into steps */
export function useWorkshop({ track, stage, holder, wipe }: Refs) {
  const [state, setState] = useState<WorkshopState>("waiting")
  const [step, setStep] = useState(0)
  const [scene, setScene] = useState<Scene | null>(null)
  const player = useRef<Player | null>(null)

  useEffect(() => {
    const [section, target] = [track.current, holder.current]
    if (!section || !target || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let live = true

    const follow = () => {
      const r = section.getBoundingClientRect()
      const room = r.height - (stage.current?.clientHeight ?? 0)
      const pinnedAt = stage.current ? parseFloat(getComputedStyle(stage.current).top) || 0 : 0
      const progress = Math.max(0, Math.min(1, (pinnedAt - r.top) / Math.max(1, room)))
      const next = Math.min(STEP_COUNT - 1, Math.floor(progress * SPAN))
      setStep(next)
      player.current?.goTo(next, progress > 0.97)
    }
    const cut = (change: () => void) => {
      const cover = wipe.current
      if (!cover) return change()
      const timing: KeyframeAnimationOptions = { duration: 260, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" }
      cover.animate([{ translate: "0 101%" }, { translate: "0 0" }], timing).onfinish = () => {
        change()
        requestAnimationFrame(() => cover.animate([{ translate: "0 0" }, { translate: "0 -101%" }], timing))
      }
    }
    const load = async () => {
      if (!hasWebGL2()) return setState("unavailable")
      try {
        const { playWorkshop } = await import("@/lib/workshop/player")
        if (!live) return
        const made = await playWorkshop(target, {
          cut,
          scene: setScene,
          ground: (color) => stage.current?.style.setProperty("background-color", color),
        })
        if (!live) return made.destroy()
        player.current = made
        const { color, artwork } = useHomeShirt.getState()
        if (color && artwork) made.wear({ cloth: color.hex, dark: color.is_dark, art: artwork })
        follow()
        setState("playing")
      } catch (e) {
        console.error("[workshop]", e)
        if (live) setState("unavailable")
      }
    }

    const near = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      near.disconnect()
      void load()
    }, { rootMargin: "1200px" })
    near.observe(section)
    const dress = useHomeShirt.subscribe(({ color, artwork }) => {
      if (color && artwork) player.current?.wear({ cloth: color.hex, dark: color.is_dark, art: artwork })
    })
    addEventListener("scroll", follow, { passive: true })
    addEventListener("resize", follow)
    return () => {
      live = false
      near.disconnect()
      dress()
      removeEventListener("scroll", follow)
      removeEventListener("resize", follow)
      player.current?.destroy()
      player.current = null
    }
  }, [track, stage, holder, wipe])

  function goTo(i: number): void {
    const [section, pinned] = [track.current, stage.current]
    if (!section || !pinned) return
    const top = section.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(pinned).top) || 0)
    scrollTo({ top: top + (section.offsetHeight - pinned.clientHeight) * ((i + 0.4) / SPAN), behavior: "smooth" })
  }
  return { state, step, caption: scene?.step ?? step, passing: scene?.passing ?? false, goTo }
}
