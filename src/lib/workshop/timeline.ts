import { clamp } from "./shapes"

/** Scene time runs from 0 to END; every position is a function of it, so any moment can be drawn on its own */
export const END = 19.7
/** The scene waits here for the visitor to scroll on, one per step */
export const HOLD = [0.98, 4.0, 8.3, 12.35, 15.86, 18.3]
/** A step reached by a jump, not by the one before it, starts here */
export const ENTER = [0, 2.45, 5.2, 9.45, 13.5, 16.7]
/** Where along the floor each step happens */
export const STATION = [0, 3.7, 7.5, 11.2, 16.2, 20.2]
/** Height and depth of the work tops */
export const TOP = 0.74
export const DEPTH = 0.6
/** The shirt's size in the scene, and how thin it lies on a table */
export const SHIRT = 0.98
export const LYING = 0.11

export type Keys = readonly (readonly [time: number, value: number])[]

function between(t: number, keys: Keys, curve: (share: number) => number): number {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    if (t >= keys[i][0]) continue
    const [[t0, from], [t1, to]] = [keys[i - 1], keys[i]]
    return from + (to - from) * curve((t - t0) / (t1 - t0))
  }
  return keys[keys.length - 1][1]
}

export const ease = (t: number, keys: Keys): number => between(t, keys, (x) => x * x * (3 - 2 * x))

/** Steady, with soft ends: how someone walks */
const SOFT = 0.16
export const walk = (t: number, keys: Keys): number =>
  between(t, keys, (x) => {
    const full = 2 * SOFT * (1 - SOFT)
    if (x < SOFT) return (x * x) / full
    if (x > 1 - SOFT) return 1 - (1 - x) ** 2 / full
    return (x - SOFT / 2) / (1 - SOFT)
  })

export type Window = readonly [start: number, full: number, fading: number, end: number]
/** Rises to 1 and falls back to 0; several windows add up */
export const during = (t: number, ...windows: Window[]): number =>
  windows.reduce((sum, [a, b, c, d]) => sum + ease(t, [[a, 0], [b, 1], [c, 1], [d, 0]]), 0)

const PLACE: Keys = [
  [0, 0.62], [1, 0.62], [1.32, 1.05], [1.6, 1.05], [2.6, 3.7], [4.4, 3.7], [5.4, 7.5], [8.7, 7.5], [9.6, 10.35], [10.15, 10.35],
  [11.3, 12.75], [12.85, 12.75], [13.7, 16.2], [16.05, 16.2], [17, 19.65], [17.35, 19.65], [17.75, 20.1], [18.55, 20.1],
]
const HEADING: Keys = [
  [0, -1], [0.95, -1], [1.2, 1], [1.3, 0.5], [1.55, 0.5], [1.75, 1.05], [2.4, 1.05], [2.62, 0], [4.4, 0], [4.6, 1.05], [5.2, 1.05],
  [5.42, 0], [8.7, 0], [8.9, 1.05], [9.4, 1.05], [9.65, 0.1], [10.15, 0.1], [10.35, 0.75], [11.1, 0.75], [11.35, 0], [12.85, 0],
  [13, 1.05], [13.5, 1.05], [13.72, 0], [16.05, 0], [16.25, 1.05], [16.9, 1.05], [17, 1.35], [17.35, 1.35], [17.6, 1.57],
]

export interface Frame {
  t: number
  now: number
  x: number
  z: number
  yaw: number
  bob: number
  /** 0 standing, 1 at full walking speed */
  walking: number
  /** Steps taken; a whole number is one left and one right */
  steps: number
  /** 0 on foot, 1 on the scooter */
  riding: number
  /** How far the scooter has driven off */
  driven: number
  scooterX: number
  /** The printer is running */
  printing: number
  /** Arms up for the finished print */
  glad: number
  /** Walking behind the machines, the shirt is held higher */
  behind: number
}

export function frameAt(t: number, now: number): Frame {
  const x = walk(t, PLACE)
  const speed = (walk(t + 0.02, PLACE) - walk(t - 0.02, PLACE)) / 0.04
  const riding = ease(t, [[17.35, 0], [17.75, 1]])
  const walking = clamp(speed / 2.2) * (1 - riding)
  const steps = x * 1.02
  const behind = during(t, [2.2, 2.42, 2.52, 2.72], [4.16, 4.38, 5.3, 5.5], [8.5, 8.7, 9.45, 9.65], [12.88, 13.05, 13.55, 13.75])
  const driven = t > 18.55 ? (t - 18.55) ** 2 * 7.5 : 0
  return {
    t,
    now,
    x,
    z: riding * DEPTH * 0.2 - 0.46 * behind,
    yaw: ease(t, HEADING),
    bob: (-0.03 + 0.035 * Math.abs(Math.cos(steps * Math.PI * 2))) * walking,
    walking,
    steps,
    riding,
    driven,
    scooterX: STATION[5] + 0.5 + driven,
    printing: during(t, [6.05, 6.2, 7.95, 8.1]),
    glad: during(t, [8.08, 8.16, 8.26, 8.36]),
    behind,
  }
}
