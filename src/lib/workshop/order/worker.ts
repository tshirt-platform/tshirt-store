import * as THREE from "three"
import { act, type Gaze, type Grips } from "../acting"
import { Drop, type Look, type Pose } from "../drop"
import { group } from "../shapes"
import { moveShirt } from "../shirt-path"
import { createHelmet } from "../stage"
import type { Tee } from "../tee"
import { ease, frameAt, TOP, type Frame } from "../timeline"
import { momentOf, swapped, type Post } from "./plan"

const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** 0 when a round starts, 1 once the worker has settled into it */
export const settled = (into: number): number => ease(into, [[0, 0], [0.75, 1]])

/** Carries a drop from where one round ended to where the next begins */
export function blendPose(from: Pose, to: Pose, k: number): Pose {
  if (k >= 1) return to
  const numbers = ["x", "y", "z", "yaw", "bob", "squash", "lean", "roll", "twist", "mouth"] as const
  const mixed = Object.fromEntries(numbers.map((n) => [n, mix(from[n], to[n], k)])) as Pick<Pose, (typeof numbers)[number]>
  const { look } = to
  return {
    ...to,
    ...mixed,
    look: { yaw: mix(from.look.yaw, look.yaw, k), pitch: mix(from.look.pitch, look.pitch, k), roll: mix(from.look.roll, look.roll, k) },
    feet: to.feet.map((f, i) => {
      const was = from.feet[i]
      return { x: mix(was.x, f.x, k), y: mix(was.y, f.y, k), z: mix(was.z, f.z, k), pitch: mix(was.pitch, f.pitch, k), yaw: mix(was.yaw, f.yaw, k) }
    }),
    hands: to.hands.map((h, i) => from.hands[i].clone().lerp(h, k)),
  }
}

/** Up on a step, with the hands kept above the edge of the bed: from the floor the arms would come through it */
function overTheBed(pose: Pose): void {
  pose.y += 0.2
  for (const hand of pose.hands) hand.y = Math.max(hand.y, TOP + 0.3)
}

export interface Machine {
  update(frame: Frame, shirt: { into: number; there: number }): void
  printed?: (t: number) => number
  grips?: Partial<Grips>
}

/** One drop at one machine, doing the same job over and over */
export class Worker {
  readonly set = group()
  private readonly drop: Drop
  private round = { into: 0, from: null as Pose | null, last: null as Pose | null }

  constructor(readonly post: Post, look: Look, helmet: string | null, readonly tee: Tee | null, private readonly machine: Machine) {
    this.drop = new Drop(this.set, look)
    if (helmet) this.drop.head.add(createHelmet(helmet))
    if (tee) this.set.add(tee.mesh)
  }

  update(seconds: number, gaze: Gaze, underbase: boolean): void {
    const { t, into } = momentOf(this.post, seconds)
    const frame = frameAt(t, seconds + this.post.length)
    const there = swapped(this.post, into)
    const { mesh } = this.tee ?? {}
    if (this.tee && mesh) {
      moveShirt(mesh, frame)
      // Out of the tunnel, along the belt
      // A new shirt is laid on from above
      if ((this.post === "press" || this.post === "printer") && into < 1) mesh.position.y += 0.35 * (1 - there)
      if (this.post === "dryer") mesh.position.x -= 1.15 * (1 - ease(into, [[0, 0], [1.6, 1]]))
      else mesh.scale.multiplyScalar(Math.max(0.001, there))
      if (this.post === "dryer") mesh.scale.multiplyScalar(ease(into, [[6.38, 1], [6.6, 0.001]]))
      mesh.updateMatrixWorld()
      this.tee.print(this.machine.printed?.(t) ?? (t > 7.95 ? 1 : 0), underbase)
    }
    this.machine.update(frame, { into, there })

    const nowhere = () => new THREE.Vector3()
    const grips: Grips = { shirt: mesh ?? this.set, pressHandle: nowhere, printButton: nowhere, boxSide: nowhere, ...this.machine.grips }
    const pose = act(frame, gaze, grips)
    if (this.post === "press") overTheBed(pose)
    if (into < this.round.into) this.round.from = this.round.last
    const shown = this.round.from ? blendPose(this.round.from, pose, settled(into)) : pose
    this.round = { into, from: this.round.from, last: shown }
    this.drop.pose(shown)
  }
}
