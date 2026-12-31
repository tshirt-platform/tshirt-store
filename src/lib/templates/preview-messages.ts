import { z } from "zod"
import { linesSchema } from "./schema"

const cloth = z.object({ hex: z.string().regex(/^#[0-9a-fA-F]{6}$/), is_dark: z.boolean() })
const id = z.number().int()

/** What the admin page may ask of the preview. The other side is src/admin/lib/template-preview.ts in tshirt-backend */
export const askSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("template-preview:hello") }),
  z.object({ type: z.literal("template-preview:draw"), id, lines: linesSchema, cloths: z.array(cloth).min(1).max(3) }),
  z.object({ type: z.literal("template-preview:export"), id, lines: linesSchema.min(1), cloth, size: z.number().int().min(100).max(800) }),
])
export type PreviewAsk = z.infer<typeof askSchema>

export type PreviewAnswer =
  | { type: "template-preview:ready" }
  /** How high every line came out, in scene units */
  | { type: "template-preview:drawn"; id: number; heights: number[] }
  | { type: "template-preview:picture"; id: number; png: Blob | null }
