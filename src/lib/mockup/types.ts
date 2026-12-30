import { z } from "zod"
import type { DesignSide } from "@tshirt-platform/shared"

export const mockupIdSchema = z.string().regex(/^[a-f0-9]{12}$/)

const point = z.tuple([z.number(), z.number()])
const pair = z.tuple([z.number(), z.number()])

/** A photo of someone in a plain shirt, split into layers by tshirt-render (its README explains them) */
export const mockupSchema = z.object({
  id: mockupIdSchema,
  name: z.string(),
  width: z.number().positive(),
  height: z.number().positive(),
  version: z.number().int(),
  /** A black shirt, for black and navy fabric */
  dark: z.boolean(),
  /** Hair or a hand lies over the shirt */
  front: z.boolean(),
  /** 4 rows, collar to hem, of 3 points: left edge, centre line, right edge; thousandths of the width */
  mesh: z.array(z.array(point).length(3)).length(4),
  /** What a tight crop is centred on, 0..1 of the photo */
  focus: pair,
  /** How much darker the print gets towards its left and right side */
  away: pair,
  /** Colour and strength of the light on a black shirt */
  tint: z.tuple([z.number(), z.number(), z.number()]),
  lit: z.number(),
})

export type Mockup = z.infer<typeof mockupSchema>
export type MockupsBySide = Record<DesignSide, Mockup[]>

export const MOCKUP_FILES = ["cloth", "plate", "maps", "front"] as const
export type MockupFile = (typeof MOCKUP_FILES)[number]

/** The visible part of a photo, 0..1 of its width and height */
export interface View {
  x: number
  y: number
  w: number
  h: number
}
