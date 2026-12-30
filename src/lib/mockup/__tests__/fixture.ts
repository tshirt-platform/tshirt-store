import type { Mockup } from "../types"

export const mockup = (over: Partial<Mockup> = {}): Mockup => ({
  id: "abc123def456",
  name: "Nữ, nắng",
  width: 1600,
  height: 2000,
  version: 7,
  dark: false,
  front: false,
  mesh: [0, 1, 2, 3].map((row) => [0, 1, 2].map((col): [number, number] => [350 + col * 150, 400 + row * 140])),
  focus: [0.5, 0.5],
  away: [0, 0],
  tint: [1, 1, 1],
  lit: 1,
  ...over,
})
