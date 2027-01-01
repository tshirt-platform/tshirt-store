import * as THREE from "three"
import { mixHex } from "@/lib/mockup/color"
import type { Gaze } from "../acting"
import { frameShot, type Shot } from "../camera"
import { CYAN, INK, LEAF, ORANGE, PAPER, PINK, SUN, WHITE } from "../ink"
import { group } from "../shapes"
import { createStage } from "../stage"
import { loadTeeGeometry } from "../tee"
import type { Outfit } from "../scene"
import { createCrew } from "./crew"
import { createHome } from "./home"
import { POST_X, POSTS, type View } from "./plan"
import { createRoom } from "./room"
import { createStreet } from "./street"

/** Machines further off than this are not in the picture */
const IN_SIGHT = 6.2
const GROUND = { shop: LEAF, street: mixHex(LEAF, "#ffffff", 0.56), home: mixHex(PINK, "#ffffff", 0.52) }
const SKY = { shop: PAPER, street: CYAN, home: SUN }
/** Cloth and mark of the shirts that belong to other orders */
const OTHERS = [[WHITE, PINK], [SUN, INK], [PINK, WHITE], [ORANGE, WHITE], [WHITE, LEAF]]

export interface OrderedShirt extends Outfit {
  /** Printed on the back only */
  onBack: boolean
}

export interface OrderScene {
  /** The shirts of this order; one that is not in the works yet is only seen on the screen */
  wear(shirts: OrderedShirt[]): void
  show(view: View): void
  draw(seconds: number, shot: Shot, gaze: Gaze): void
  destroy(): void
}

/** A plain mark, so that a neighbour's shirt is never mistaken for the customer's */
function mark(color: string, i: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  ;[canvas.width, canvas.height] = [210, 300]
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas
  ctx.fillStyle = color
  ctx.translate(105, 80)
  ctx.beginPath()
  for (let k = 0; k < 24; k++) {
    const r = k % 2 === 0 ? 72 : i % 2 === 0 ? 40 : 60
    ctx.lineTo(Math.cos((k / 24) * Math.PI * 2) * r, Math.sin((k / 24) * Math.PI * 2) * r)
  }
  ctx.fill()
  return canvas
}

export async function createOrderScene(holder: HTMLElement): Promise<OrderScene> {
  const cloth = await loadTeeGeometry()
  const stage = createStage(holder)
  const sets = { shop: group(), street: group(), home: group() }
  stage.scene.add(...Object.values(sets))
  const room = createRoom(sets.shop)
  const crew = createCrew(sets.shop, cloth)
  const street = createStreet(sets.street)
  const home = createHome(sets.home)
  const sky = new THREE.Color()
  const others = OTHERS.map(([hex, ink], i) => ({ cloth: hex, dark: false, art: mark(ink, i) }))
  const underbase = new Map(POSTS.map((p) => [p, false]))
  let outfits: OrderedShirt[] = []
  let view: View = { place: "shop", posts: ["file"] }

  function dress(): void {
    POSTS.forEach((post, i) => {
      const own = outfits.length > 0 && view.posts.includes(post) ? outfits[i % outfits.length] : others[i]
      underbase.set(post, own.dark)
      crew.dress(post, own.cloth, own.art)
    })
  }
  dress()

  return {
    wear(next) {
      outfits = next
      dress()
      if (next[0]) home.wear(next[0].cloth, next[0].onBack ? null : next[0].art)
    },
    show(next) {
      view = next
      dress()
    },
    draw(seconds, shot, gaze) {
      const [width, height] = stage.fit()
      for (const [name, set] of Object.entries(sets)) set.visible = name === view.place
      let at = shot
      if (view.place === "shop") {
        room.update()
        for (const worker of crew.workers) {
          worker.set.visible = Math.abs(POST_X[worker.post] - shot.x) < IN_SIGHT
          if (worker.set.visible) worker.update(seconds, gaze, underbase.get(worker.post) ?? false)
        }
      } else if (view.place === "street") at = { x: street.update(seconds, gaze) + 0.1, closer: -0.4, higher: 0.1 }
      else {
        home.update(seconds, gaze)
        at = { x: -0.1, closer: 0.3, higher: 0.1 }
      }
      stage.floorPaint.color.set(GROUND[view.place])
      frameShot(stage.camera, at, gaze, width, height)
      stage.render(at.x, sky.set(SKY[view.place]))
    },
    destroy: stage.destroy,
  }
}
