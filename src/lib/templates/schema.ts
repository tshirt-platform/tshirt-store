import { z } from "zod"
import type { DesignTemplate, TemplateLine } from "@/lib/canvas/templates"

const color = z.string().regex(/^(ink|paper|#[0-9a-fA-F]{6})$/)

/** What may be drawn. The same limits as in tshirt-backend, src/lib/design-templates/lines.ts */
export const lineSchema: z.ZodType<TemplateLine> = z.object({
  text: z.string().min(1).max(60),
  font: z.string().max(40),
  color,
  outline: color.optional(),
  block: color.optional(),
  band: color.optional(),
  curve: z.number().min(-100).max(100).optional(),
  spacing: z.number().min(0).max(300).optional(),
  worn: z.boolean().optional(),
  width: z.number().min(60).max(800),
  y: z.number().min(40).max(800),
  x: z.number().min(-360).max(360).optional(),
  maxHeight: z.number().min(20).max(800).optional(),
  angle: z.number().min(-90).max(90).optional(),
})
export const linesSchema = z.array(lineSchema).max(8)

const version = z.string().regex(/^[\w-]{1,64}$/)

const base = {
  id: z.string().regex(/^[\w-]{1,64}$/),
  name: z.string().min(1),
  cloth: z.string(),
}
const templateSchema = z.discriminatedUnion("kind", [
  z.object({ ...base, kind: z.literal("text"), lines: linesSchema.min(1) }),
  z.object({ ...base, kind: z.literal("picture"), picture: z.object({ version }), thumb_version: version.nullish() }),
])

/** Reads the backend's answer. A template this version cannot draw is left out, the others stay */
export function readTemplates(body: unknown): DesignTemplate[] {
  const { design_templates } = z.object({ design_templates: z.array(z.unknown()) }).parse(body)
  return design_templates.flatMap((raw): DesignTemplate[] => {
    const parsed = templateSchema.safeParse(raw)
    if (!parsed.success) return []
    if (parsed.data.kind === "text") return [parsed.data]
    const { id, name, cloth, picture, thumb_version } = parsed.data
    // Through this site, so that a canvas may read them whatever the bucket allows
    const at = (file: string, v: string) => `/api/design-templates/${id}/${file}?v=${v}`
    return [{ id, name, cloth, kind: "picture", src: at("picture", picture.version), thumb: at("thumb", thumb_version ?? picture.version) }]
  })
}
