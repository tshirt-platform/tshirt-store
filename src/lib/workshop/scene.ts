import * as THREE from "three"
import { act, type Gaze } from "./acting"
import { aim, aimAt } from "./camera"
import { Drop } from "./drop"
import { LEAF, ORANGE, PAPER, PINK, SUN } from "./ink"
import { moveShirt } from "./shirt-path"
import { createHelmet, createStage } from "./stage"
import { createDryer } from "./stations/dryer"
import { createPacking } from "./stations/packing"
import { createPress } from "./stations/press"
import { createPrinter } from "./stations/printer"
import { createScooter } from "./stations/scooter"
import { createStart } from "./stations/start"
import { createTee, loadTeeGeometry } from "./tee"
import { ease, frameAt } from "./timeline"

const GROUND = [LEAF, SUN, PAPER, ORANGE, SUN, LEAF].map((c) => new THREE.Color(c))

export interface Outfit {
  cloth: string
  dark: boolean
  art: HTMLCanvasElement
}

export interface Workshop {
  wear(outfit: Outfit): void
  /** Draws the moment `t`; returns the ground colour as CSS */
  draw(t: number, now: number, gaze: Gaze): string
  destroy(): void
}

/** Throws when the browser cannot draw it; the caller then keeps the written steps */
export async function createWorkshop(holder: HTMLElement): Promise<Workshop> {
  const cloth = await loadTeeGeometry()
  const stage = createStage(holder)
  const { scene, camera, floorPaint } = stage

  const shirt = createTee(cloth, "#f4f4f0")
  const rack = ["#f4f4f0", PINK, LEAF].map((c) => createTee(cloth, c))
  const start = createStart(scene, rack)
  const press = createPress(scene)
  const printer = createPrinter(scene)
  const packing = createPacking(scene)
  const stations = [start, press, printer, createDryer(scene), packing, createScooter(scene)]
  const drop = new Drop(scene)
  const helmet = createHelmet(SUN)
  drop.head.add(helmet)
  scene.add(shirt.mesh)

  const grips = { shirt: shirt.mesh, pressHandle: press.grip, printButton: printer.button, boxSide: packing.side }
  let underbase = false

  return {
    wear({ cloth: hex, dark, art }) {
      underbase = dark
      shirt.setCloth(hex)
      shirt.setArt(art)
      rack[0].setCloth(hex)
      start.show(hex, art)
    },
    draw(t, now, gaze) {
      const [width, height] = stage.fit()
      const frame = frameAt(t, now)
      moveShirt(shirt.mesh, frame)
      shirt.mesh.updateMatrixWorld()
      shirt.print(printer.printed(t), underbase)
      for (const station of stations) station.update(frame)
      helmet.visible = t > 17.42
      helmet.scale.setScalar(ease(t, [[17.42, 0.3], [17.52, 1]]))
      drop.pose(act(frame, gaze, grips))

      // The ground takes the colour of the station
      const place = ease(t, [[1.4, 0], [2.3, 1], [4.5, 1], [5.2, 2], [8.8, 2], [9.5, 3], [12.9, 3], [13.6, 4], [16.2, 4], [16.9, 5]])
      const from = Math.min(GROUND.length - 2, Math.floor(place))
      floorPaint.color.copy(GROUND[from]).lerp(GROUND[from + 1], place - from)
      aim(camera, t, gaze, width, height)
      stage.render(aimAt(t), floorPaint.color)
      return `#${floorPaint.color.getHexString()}`
    },
    destroy: stage.destroy,
  }
}
