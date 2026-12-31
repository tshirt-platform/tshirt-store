import * as THREE from "three"
import { ink, screen } from "./ink"
import { mesh } from "./shapes"

export interface Stage {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  floorPaint: THREE.MeshLambertMaterial
  /** Follows the size of the holder and returns it */
  fit(): [width: number, height: number]
  /** Draws with the light over `x`, on a plain ground */
  render(x: number, ground: THREE.Color): void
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

/** Camera, light and floor. Throws when the browser cannot draw it */
export function createStage(holder: HTMLElement): Stage {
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
  scene.add(floor)
  let [width, height] = [0, 0]

  return {
    scene,
    camera,
    floorPaint,
    fit() {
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
      return [w, h]
    },
    render(x, ground) {
      renderer.setClearColor(ground, 1)
      sun.target.position.set(x, 1, 0.2)
      sun.position.set(x - 2.7, 6.2, 7)
      renderer.render(scene, camera)
    },
    destroy() {
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}

/** Sits on a drop's head */
export function createHelmet(color: string): THREE.Mesh {
  const helmet = mesh(new THREE.SphereGeometry(0.335, 28, 12, 0, Math.PI * 2, 0, 1.45), color)
  helmet.position.set(0, 0.29, -0.01)
  return helmet
}
