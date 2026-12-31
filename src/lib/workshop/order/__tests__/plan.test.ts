import * as THREE from "three"
import { describe, expect, it } from "vitest"
import { act, type Grips } from "../../acting"
import type { Pose } from "../../drop"
import { moveShirt } from "../../shirt-path"
import { frameAt } from "../../timeline"
import { holdInShop, momentOf, POST_X, POSTS, roundLength, shotFor, swapped, viewFor, type Post } from "../plan"
import { blendPose, settled } from "../worker"

// Within reach of whoever uses them, and the shirt on its real way: anywhere else the hands would fly across the shop
const shirt = new THREE.Mesh()
const by = (post: Post) => () => new THREE.Vector3(POST_X[post], 1, 0.6)
const grips: Grips = { shirt, pressHandle: by("press"), printButton: by("printer"), boxSide: by("packing") }

function poseAt(post: Post, into: number): Pose {
  const { t } = momentOf(post, into - POSTS.indexOf(post) * 1.7 + roundLength(post) * 4)
  moveShirt(shirt, frameAt(t, 0))
  shirt.updateMatrixWorld()
  return act(frameAt(t, 0), { x: 0, y: 0 }, grips)
}

describe("rounds", () => {
  it.each(POSTS)("%s keeps its worker at the machine", (post) => {
    for (let s = 0; s < roundLength(post); s += 0.1) {
      expect(Math.abs(frameAt(momentOf(post, s).t, 0).x - POST_X[post])).toBeLessThan(0.7)
    }
  })

  it.each(POSTS)("%s has no shirt in sight when one round turns into the next", (post) => {
    expect(swapped(post, 0)).toBe(0)
    expect(swapped(post, roundLength(post))).toBe(0)
    expect(swapped(post, roundLength(post) / 2)).toBe(1)
  })

  it.each(POSTS)("%s ends and starts a round without the worker jumping", (post) => {
    const last = poseAt(post, roundLength(post) - 0.001)
    let before = last
    for (let into = 0.001; into < 1; into += 1 / 60) {
      const now = blendPose(last, poseAt(post, into), settled(into))
      now.hands.forEach((hand, i) => expect(hand.distanceTo(before.hands[i])).toBeLessThan(0.12))
      now.feet.forEach((foot, i) => expect(Math.hypot(foot.x - before.feet[i].x, foot.z - before.feet[i].z)).toBeLessThan(0.05))
      before = now
    }
  })
})

describe("views", () => {
  it("follows the order's own state", () => {
    expect(viewFor(0, false)).toEqual({ place: "shop", posts: ["file"] })
    expect(viewFor(0, true)).toEqual({ place: "shop", posts: ["press"] })
    expect(viewFor(1, true).posts).toEqual(["printer", "dryer", "packing"])
    expect(viewFor(2, true).place).toBe("street")
    expect(viewFor(3, true).place).toBe("home")
  })

  it("goes round the posts of a step and starts over", () => {
    const view = viewFor(1, true)
    expect([0, 11, 21, 31].map((s) => shotFor(view, s).x)).toEqual([POST_X.printer, POST_X.dryer, POST_X.packing, POST_X.printer])
  })

  it("keeps a drag inside the shop", () => {
    expect(holdInShop(-5)).toBe(POST_X.file)
    expect(holdInShop(99)).toBeCloseTo(POST_X.packing + 0.4)
  })
})
