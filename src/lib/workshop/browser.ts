export function hasWebGL2(): boolean {
  const gl = document.createElement("canvas").getContext("webgl2")
  gl?.getExtension("WEBGL_lose_context")?.loseContext()
  return gl !== null
}

/** Covers the picture from below, changes it, and uncovers it upwards */
export function wipeOver(cover: HTMLElement | null, change: () => void): void {
  if (!cover) return change()
  const timing: KeyframeAnimationOptions = { duration: 260, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" }
  cover.animate([{ translate: "0 101%" }, { translate: "0 0" }], timing).onfinish = () => {
    change()
    requestAnimationFrame(() => cover.animate([{ translate: "0 0" }, { translate: "0 -101%" }], timing))
  }
}
