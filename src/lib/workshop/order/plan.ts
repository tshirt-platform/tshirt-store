import type { Shot } from "../camera"
import { ease, STATION, type Keys } from "../timeline"

/** The set a shot is taken on. Moving within one is a glide, between two a cut */
export type Place = "shop" | "street" | "home"
export type Post = "file" | "press" | "printer" | "dryer" | "packing"

/** What one worker repeats: seconds into the round, and the moment of the process shown then */
export const ROUNDS: Record<Post, Keys> = {
  file: [[0, 0], [1.9, 0.56], [2.6, 0.95], [5.2, 0.95]],
  press: [[0, 2.96], [1.4, 3.42], [3.2, 3.62], [4.6, 4.05]],
  printer: [[0, 5.82], [1, 6.12], [7.6, 7.95], [8.6, 8.2], [9.4, 8.34]],
  dryer: [[0, 11.32], [1.9, 11.32], [4, 12.1], [5.8, 12.6], [6.6, 12.84]],
  packing: [[0, 14], [3.4, 15.08], [4.6, 15.5], [5.8, 15.84], [7.4, 15.84]],
}
export const POSTS = Object.keys(ROUNDS) as Post[]
export const POST_X: Record<Post, number> = { file: STATION[0], press: STATION[1], printer: STATION[2], dryer: 12.4, packing: STATION[4] }

export const roundLength = (post: Post): number => ROUNDS[post][ROUNDS[post].length - 1][0]

/** The moment `post` shows after `seconds`, and how far into its round that is. Workers start out of step */
export function momentOf(post: Post, seconds: number): { t: number; into: number } {
  const into = (seconds + POSTS.indexOf(post) * 1.7) % roundLength(post)
  return { t: ease(into, ROUNDS[post]), into }
}

/** A shirt comes in at the start of a round and is swapped for the next at the end */
export const swapped = (post: Post, into: number): number => {
  const length = roundLength(post)
  return ease(into, [[0, 0], [0.3, 1], [length - 0.22, 1], [length, 0]])
}

export interface View {
  place: Place
  /** Posts working on this order; the camera goes from one to the next */
  posts: Post[]
}

const SHOP = (...posts: Post[]): View => ({ place: "shop", posts })

/** What is shown for each step of PROGRESS_STEPS. An approved proof has a blank shirt being pressed for it */
export function viewFor(step: number, approved: boolean): View {
  if (step <= 0) return SHOP(approved ? "press" : "file")
  if (step === 1) return SHOP("printer", "dryer", "packing")
  return { place: step === 2 ? "street" : "home", posts: [] }
}

const SHOTS: Record<Post, Omit<Shot, "x">> = {
  file: { closer: 0, higher: 0 },
  press: { closer: 0.1, higher: 0.5 },
  printer: { closer: 0.7, higher: 0.6 },
  dryer: { closer: 0.2, higher: 0.2 },
  packing: { closer: 0.5, higher: 1 },
}
/** Seconds the camera stays at one post before it goes to the next */
const STAY = 10

/** `since` counts from when the view came up */
export function shotFor({ posts }: View, since: number): Shot {
  const post = posts[Math.floor(since / STAY) % posts.length] ?? "file"
  return { x: POST_X[post] + (post === "file" ? 0.28 : 0), ...SHOTS[post] }
}

/** How far a drag may take the camera */
export const holdInShop = (x: number): number => Math.max(POST_X.file, Math.min(POST_X.packing + 0.4, x))
