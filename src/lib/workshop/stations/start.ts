import * as THREE from "three"
import { MOCKUP_AREA } from "@tshirt-platform/shared"
import { INK, LEAF, ORANGE, PINK, WHITE } from "../ink"
import { at, ball, box, cylinder, disc, group, tube } from "../shapes"
import type { Tee } from "../tee"
import { ease, type Frame } from "../timeline"

export const RAIL = { y: 1.215, z: -0.75, turn: 1.05, scale: 0.8, x: (i: number) => 1.33 + i * 0.3 }
const BAR = 1.62
const SCAN = { width: 594, height: 756, artWidth: 483, top: 46 }

function drawScan(ctx: CanvasRenderingContext2D, cloth: string, art: HTMLCanvasElement | null, share: number): void {
  const { width, height, artWidth, top } = SCAN
  const left = (width - artWidth) / 2
  const artHeight = (artWidth * MOCKUP_AREA.heightMm) / MOCKUP_AREA.widthMm
  const line = top + artHeight * share
  ctx.fillStyle = cloth
  ctx.fillRect(0, 0, width, height)
  if (art) ctx.drawImage(art, left, top, artWidth, artHeight)
  ctx.strokeStyle = PINK
  ctx.lineWidth = 5
  ctx.setLineDash([16, 12])
  ctx.strokeRect(left, top, artWidth, artHeight)
  ctx.fillStyle = "rgba(0,168,120,.22)"
  ctx.fillRect(left, top, artWidth, line - top)
  ctx.fillStyle = LEAF
  ctx.fillRect(24, line - 4, width - 48, 9)
}

/** The file on a big screen, and the rack a blank shirt is taken from. Both are left behind to the left */
export function createStart(scene: THREE.Object3D, rack: Tee[]) {
  const canvas = document.createElement("canvas")
  canvas.width = SCAN.width
  canvas.height = SCAN.height
  const ctx = canvas.getContext("2d")
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.3), new THREE.MeshBasicMaterial({ map: texture }))
  picture.position.z = 0.052
  const monitor = at(group(box(1.16, 1.44, 0.1, INK, 0.05), picture), 0, 1.24, -0.35, 0, 0.42)
  const foot = group(at(box(0.12, 0.6, 0.1, INK), -0.56, 0.3, -0.42, 0, 0.42), at(box(0.7, 0.06, 0.46, INK), -0.56, 0.03, -0.42, 0, 0.42))
  const tick = tube([[-0.06, 0.005, 0.035], [-0.015, -0.045, 0.035], [0.07, 0.05, 0.035]], 0.014, WHITE, false)
  const stamp = group(disc(0.15, 0.05, PINK), tick)
  stamp.rotation.y = 0.42

  const hangers = rack.map((tee, i) => {
    tee.mesh.scale.setScalar(RAIL.scale)
    at(tee.mesh, RAIL.x(i), RAIL.y, RAIL.z, 0, RAIL.turn)
    const hook = tube([[0, -0.175, 0], [0, -0.1, 0], [0.005, -0.062, 0], [0.04, -0.03, 0], [0.043, 0.012, 0], [0.012, 0.036, 0], [-0.028, 0.02, 0]], 0.009, INK)
    const shoulders = tube([[-0.17, -0.262, 0], [-0.085, -0.212, 0], [0, -0.175, 0], [0.085, -0.212, 0], [0.17, -0.262, 0]], 0.016, ORANGE)
    return at(group(hook, shoulders), RAIL.x(i), BAR, RAIL.z, 0, RAIL.turn)
  })
  const legs = [0.95, 2.35].flatMap((x) => [
    at(cylinder(0.022, BAR - 0.06, INK), x, (BAR + 0.06) / 2, RAIL.z),
    at(box(0.06, 0.05, 0.5, INK, 0.02), x, 0.1, RAIL.z),
    ...[-0.2, 0.2].map((z) => at(ball(0.045, INK), x, 0.045, RAIL.z + z)),
  ])
  const rail = group(...legs, at(cylinder(0.022, 1.5, INK), 1.65, BAR, RAIL.z, 0, 0, Math.PI / 2), ...hangers)
  scene.add(monitor, foot, stamp, rail, ...rack.map((tee) => tee.mesh))

  let drawn = -1
  let shown: { cloth: string; art: HTMLCanvasElement | null } = { cloth: WHITE, art: null }
  return {
    show(cloth: string, art: HTMLCanvasElement) {
      shown = { cloth, art }
      drawn = -1
    },
    update({ t }: Frame) {
      const away = ease(t, [[1.75, 0], [2.8, 1]]) ** 1.6 * -4.5
      const here = away > -4.4
      for (const part of [monitor, foot, rail]) part.visible = here
      monitor.position.x = away - 0.52
      foot.position.x = rail.position.x = away
      rack.forEach((tee, i) => {
        tee.mesh.position.x = RAIL.x(i) + away
        tee.mesh.visible = here && (i > 0 || t <= 1.38)
      })
      const free = Math.max(0, t - 1.38)
      hangers[0].rotation.z = 0.32 * Math.sin(free * 16) * Math.exp(-free * 3.2)

      const scan = ease(t, [[0.1, 0], [0.55, 1]])
      if (ctx && Math.abs(scan - drawn) > 0.004) {
        drawn = scan
        drawScan(ctx, shown.cloth, shown.art, scan)
        texture.needsUpdate = true
      }
      const pressed = ease(t, [[0.56, 0], [0.66, 1]])
      stamp.visible = here && pressed > 0.01
      stamp.scale.setScalar(pressed * (1 + 0.5 * Math.sin(pressed * Math.PI)))
      stamp.position.set(away - 0.12, 0.78, -0.12)
    },
  }
}
