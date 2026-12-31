import * as THREE from "three"
import { bodyGeometry, chestGeometry, headGeometry } from "./drop-shapes"
import { INK, ink, ORANGE, PINK, SUN, WHITE } from "./ink"
import { Limb } from "./limb"
import { ball, box, clamp, group, mesh, vec } from "./shapes"

export interface Foot {
  x: number
  y: number
  z: number
  pitch: number
  yaw: number
}

export interface Pose {
  now: number
  x: number
  y: number
  z: number
  yaw: number
  bob: number
  squash: number
  lean: number
  roll: number
  twist: number
  look: { yaw: number; pitch: number; roll: number }
  /** 0 smiles, 1 is wide open */
  mouth: number
  squint: boolean
  feet: Foot[]
  /** Where each hand should be, if the arm reaches */
  hands: THREE.Vector3[]
}

type Stance = Pick<Pose, "x" | "y" | "z" | "yaw" | "bob">

const ARM = 0.3
const LEG = 0.215
/** Its left is our right: hand, foot and arm 0 are on +x when it faces us */
const SIDES = [1, -1]

/** What sets one drop apart from another */
export interface Look {
  skin: string
  shirt: string
  shoes: string
  /** A design on the chest of its shirt */
  print?: THREE.Material
}
const FIRST: Look = { skin: PINK, shirt: WHITE, shoes: SUN }

/** The ink drop that works in the print shop. Nothing is pre-animated: every frame gives it joint targets */
export class Drop {
  readonly head = group()
  private readonly body = group()
  private readonly chest = group()
  private readonly eyes: THREE.Group[]
  private readonly smile: THREE.Mesh
  private readonly open: THREE.Mesh
  private readonly arms: Limb[]
  private readonly sleeves: Limb[]
  private readonly legs = SIDES.map(() => new Limb(ink(INK, { side: THREE.DoubleSide }), (f) => 0.098 + 0.014 * f))
  private readonly hands: THREE.Group[]
  private readonly feet: THREE.Group[]
  private readonly parts: THREE.Object3D[]

  constructor(scene: THREE.Object3D, { skin, shirt, shoes, print }: Look = FIRST) {
    const cloth = ink(shirt, { side: THREE.DoubleSide })
    this.arms = SIDES.map(() => new Limb(skin, (f) => 0.046 - 0.006 * f))
    this.sleeves = SIDES.map(() => new Limb(cloth, (f) => 0.076 + 0.03 * f, 8))
    const [black, white, blush] = [INK, "#ffffff", ORANGE].map((c) => ink(c, { flat: true }))
    const hips = ball(0.17, INK, [1.2, 0.7, 0.95])
    hips.position.y = -0.03
    const skull = mesh(headGeometry(), ink(skin, { low: -0.02, high: 0.42 }))
    skull.position.y = 0.265
    this.head.position.y = 0.5

    this.eyes = [-1, 1].map((k) => {
      const glint = ball(0.012, white, [1, 1.2, 0.6], false)
      glint.position.set(0.012, 0.026, 0.02)
      const eye = group(ball(0.036, black, [1, 1.55, 0.6], false), glint)
      eye.position.set(k * 0.105, 0.27, 0.292)
      eye.rotation.y = k * 0.33
      const cheek = ball(0.04, blush, [1, 0.6, 0.2], false)
      cheek.position.set(k * 0.185, 0.185, 0.232)
      cheek.rotation.y = k * 0.72
      this.head.add(eye, cheek)
      return eye
    })
    this.smile = mesh(new THREE.TorusGeometry(0.05, 0.0105, 8, 24, Math.PI), black, false)
    this.smile.rotation.z = Math.PI
    this.open = ball(0.036, black, [1, 1.2, 0.5], false)
    const mouth = group(this.smile, this.open)
    mouth.position.set(0, 0.175, 0.288)
    mouth.rotation.x = 0.3

    this.hands = SIDES.map((k) => {
      const thumb = ball(0.032, skin, [0.9, 1.5, 0.9])
      thumb.position.set(-k * 0.055, 0.028, 0.03)
      thumb.rotation.z = k * 0.6
      return group(ball(0.074, skin, [1, 1.05, 0.82]), thumb)
    })
    this.feet = SIDES.map(() => {
      const shoe = ball(0.1, shoes, [0.95, 0.82, 1.55])
      shoe.position.set(0, 0.062, 0.05)
      const sole = box(0.2, 0.05, 0.33, WHITE, 0.024)
      sole.position.set(0, 0.026, 0.05)
      return group(sole, shoe)
    })
    this.head.add(skull, mouth)
    this.chest.add(mesh(bodyGeometry(), cloth), this.head)
    if (print) this.chest.add(new THREE.Mesh(chestGeometry(), print))
    this.body.add(this.chest, hips)
    const limbs = [...this.arms, ...this.sleeves, ...this.legs].map((l) => l.mesh)
    this.parts = [this.body, ...limbs, ...this.hands, ...this.feet]
    scene.add(...this.parts)
  }

  remove(): void {
    for (const part of this.parts) part.removeFromParent()
  }

  /** Where a hand hangs when it has nothing to do, moved by `raise` and `swing` */
  static restingHand(i: number, p: Stance, raise: number, swing: number): THREE.Vector3 {
    const [side, ahead] = [SIDES[i] * 0.3, 0.05 + swing]
    const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)]
    return vec(p.x + c * side + s * ahead, p.y + 0.55 + raise + p.bob, p.z - s * side + c * ahead)
  }

  static standingFeet(p: Stance, apart: number): Foot[] {
    return SIDES.map((k) => ({
      x: p.x + Math.cos(p.yaw) * k * apart,
      y: p.y,
      z: p.z - Math.sin(p.yaw) * k * apart,
      pitch: 0,
      yaw: p.yaw + k * 0.18,
    }))
  }

  pose(p: Pose): void {
    const breath = Math.sin(p.now * 2.4) * 0.006
    this.body.position.set(p.x, p.y + 0.5 + p.bob + breath, p.z)
    this.body.rotation.set(0, p.yaw, 0)
    this.body.scale.set(1 + p.squash * 0.4, 1 - p.squash, 1 + p.squash * 0.4)
    this.chest.rotation.set(p.lean, p.twist, p.roll)
    this.head.rotation.set(p.look.pitch - p.lean * 0.6, p.look.yaw, p.look.roll - p.roll * 0.5, "YXZ")

    const blink = (p.now * 0.31 + 0.2) % 1
    const lid = p.squint ? 0.25 : blink < 0.03 ? Math.abs(blink - 0.015) / 0.015 : 1
    for (const eye of this.eyes) eye.scale.y = Math.max(0.08, lid)
    this.smile.visible = p.mouth < 0.3
    this.open.visible = !this.smile.visible
    this.open.scale.setScalar(0.6 + p.mouth * 0.7)

    this.body.updateMatrixWorld(true)
    const forward = vec(Math.sin(p.yaw), 0, Math.cos(p.yaw))
    const right = vec(Math.cos(p.yaw), 0, -Math.sin(p.yaw))
    SIDES.forEach((k, i) => {
      this.reach(i, k, p, forward, right)
      this.step(i, k, p.feet[i], forward)
    })
  }

  private reach(i: number, k: number, p: Pose, forward: THREE.Vector3, right: THREE.Vector3): void {
    const shoulder = this.chest.localToWorld(vec(k * 0.185, 0.405, 0))
    const hand = p.hands[i].clone()
    const toHand = hand.clone().sub(shoulder)
    const length = Math.min(toHand.length(), ARM * 2.1)
    toHand.normalize()
    hand.copy(shoulder).addScaledVector(toHand, length)
    // The elbow falls down, out and a little back, whichever way the arm points
    const half = clamp(length * 0.56, 0.1, ARM)
    const pole = right.clone().multiplyScalar(k * 0.75).add(vec(0, -0.65, 0)).addScaledVector(forward, -0.45)
    pole.addScaledVector(toHand, -pole.dot(toHand)).normalize()
    const elbow = shoulder.clone().lerp(hand, 0.5).addScaledVector(pole, Math.sqrt(Math.max(0, half * half - (length * length) / 4)))
    this.arms[i].bend(shoulder, elbow, hand)
    this.sleeves[i].bend(shoulder.clone().addScaledVector(right, -k * 0.03), elbow, hand, 0.44)
    const forearm = hand.clone().sub(elbow).normalize()
    this.hands[i].position.copy(hand)
    this.hands[i].quaternion
      .setFromUnitVectors(vec(0, -1, 0), forearm)
      .multiply(new THREE.Quaternion().setFromAxisAngle(vec(0, 1, 0), p.yaw))
  }

  private step(i: number, k: number, foot: Foot, forward: THREE.Vector3): void {
    const hip = this.body.localToWorld(vec(k * 0.1, -0.02, 0))
    const ankle = vec(foot.x, foot.y + 0.12, foot.z)
    const down = ankle.clone().sub(hip)
    const length = Math.min(down.length(), LEG * 2)
    down.normalize()
    const pole = forward.clone().addScaledVector(down, -forward.dot(down)).normalize()
    const knee = hip.clone().lerp(ankle, 0.5).addScaledVector(pole, Math.sqrt(Math.max(0, LEG * LEG - (length * length) / 4)))
    this.legs[i].bend(hip, knee, ankle)
    this.feet[i].position.set(foot.x, foot.y, foot.z)
    this.feet[i].rotation.set(foot.pitch, foot.yaw, 0, "YXZ")
  }
}
