import * as THREE from "three"
import { act, type Gaze } from "./acting"
import { aim, aimAt } from "./camera"
import { Drop } from "./drop"
import { ink, LEAF, ORANGE, PAPER, PINK, screen, SUN } from "./ink"
import { mesh } from "./shapes"
import { moveShirt } from "./shirt-path"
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

function createSun(scene: THREE.Scene): THREE.DirectionalLight {
  const sun = new THREE.DirectionalLight("#ffffff", Math.PI)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.02
  Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 0.5, far: 30 })
  scene.add(sun, sun.target)
  return sun
}

/** Throws when the browser cannot draw it; the caller then keeps the written steps */
export async function createWorkshop(holder: HTMLElement): Promise<Workshop> {
  const cloth = await loadTeeGeometry()
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%"
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  holder.append(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80)
  const sun = createSun(scene)
  const floorPaint = ink("#ffffff", { low: 0.05, high: 0.5 })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 60), floorPaint)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true

  const shirt = createTee(cloth, "#f4f4f0")
  const rack = ["#f4f4f0", PINK, LEAF].map((c) => createTee(cloth, c))
  const start = createStart(scene, rack)
  const press = createPress(scene)
  const printer = createPrinter(scene)
  const packing = createPacking(scene)
  const stations = [start, press, printer, createDryer(scene), packing, createScooter(scene)]
  const drop = new Drop(scene)
  const helmet = mesh(new THREE.SphereGeometry(0.335, 28, 12, 0, Math.PI * 2, 0, 1.45), SUN)
  helmet.position.set(0, 0.29, -0.01)
  drop.head.add(helmet)
  scene.add(floor, shirt.mesh)

  const grips = { shirt: shirt.mesh, pressHandle: press.grip, printButton: printer.button, boxSide: packing.side }
  let underbase = false
  let [width, height] = [0, 0]

  function fit(): void {
    const ratio = Math.min(2, devicePixelRatio || 1)
    const [w, h] = [holder.clientWidth, holder.clientHeight]
    if (w !== width || h !== height || renderer.getPixelRatio() !== ratio) {
      ;[width, height] = [w, h]
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
    }
    const small = w < 700
    screen.size.value.set(w * ratio, h * ratio)
    screen.dot.value = (small ? 4.6 : 6.2) * ratio
    screen.line.value = (small ? 1.5 : 2) * ratio
  }

  return {
    wear({ cloth: hex, dark, art }) {
      underbase = dark
      shirt.setCloth(hex)
      shirt.setArt(art)
      rack[0].setCloth(hex)
      start.show(hex, art)
    },
    draw(t, now, gaze) {
      fit()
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
      renderer.setClearColor(floorPaint.color, 1)

      aim(camera, t, gaze, width, height)
      const x = aimAt(t)
      sun.target.position.set(x, 1, 0.2)
      sun.position.set(x - 2.7, 6.2, 7)
      renderer.render(scene, camera)
      return floorPaint.color.getStyle()
    },
    destroy() {
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
