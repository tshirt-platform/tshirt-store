import type * as THREE from "three"
import { CYAN, LEAF, ORANGE, PINK, SUN, WHITE } from "../ink"
import { frameAt } from "../timeline"
import { createDryer } from "../stations/dryer"
import { createPacking } from "../stations/packing"
import { createPress } from "../stations/press"
import { createPrinter } from "../stations/printer"
import { createStart } from "../stations/start"
import { createTee, type Tee } from "../tee"
import type { Post } from "./plan"
import { Worker } from "./worker"

export interface Crew {
  workers: Worker[]
  /** Puts a shirt in the hands of one worker */
  dress(post: Post, cloth: string, art: HTMLCanvasElement): void
}

/** Five drops, five machines. Each is the process of the home page, held at one moment and repeated */
export function createCrew(shop: THREE.Object3D, cloth: THREE.BufferGeometry): Crew {
  const tee = () => createTee(cloth, WHITE)
  const rack = [WHITE, PINK, LEAF].map((c) => createTee(cloth, c))
  const tees: Partial<Record<Post, Tee>> = { press: tee(), printer: tee(), dryer: tee(), packing: tee() }

  const start = createStart(shop, rack)
  const press = createPress(shop)
  const printer = createPrinter(shop)
  const dryer = createDryer(shop)
  const packing = createPacking(shop)
  const workers = [
    new Worker("file", { skin: PINK, shirt: WHITE, shoes: SUN }, null, null, start),
    new Worker("press", { skin: ORANGE, shirt: PINK, shoes: WHITE }, SUN, tees.press ?? null, { update: press.update, grips: { pressHandle: press.grip } }),
    new Worker("printer", { skin: PINK, shirt: SUN, shoes: LEAF }, null, tees.printer ?? null, {
      update: printer.update,
      printed: printer.printed,
      grips: { printButton: printer.button },
    }),
    new Worker("dryer", { skin: CYAN, shirt: WHITE, shoes: PINK }, null, tees.dryer ?? null, {
      // The lamps run while a shirt is still coming out
      update: (frame, { into }) => dryer.update(into < 2.2 ? { ...frameAt(10.6, frame.now) } : frame),
    }),
    new Worker("packing", { skin: SUN, shirt: LEAF, shoes: PINK }, WHITE, tees.packing ?? null, {
      update(frame, { there }) {
        packing.update(frame)
        packing.parcel.scale.set(there, packing.parcel.scale.y * there, there)
      },
      grips: { boxSide: packing.side },
    }),
  ]
  shop.add(...workers.map((w) => w.set))
  // Those out of sight are not drawn, but their machines have to stand in the right place
  for (const worker of workers) worker.update(0, { x: 0, y: 0 }, false)

  return {
    workers,
    dress(post, hex, art) {
      if (post === "file") {
        rack[0].setCloth(hex)
        start.show(hex, art)
      }
      tees[post]?.setCloth(hex)
      tees[post]?.setArt(art)
    },
  }
}
