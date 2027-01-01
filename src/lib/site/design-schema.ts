import { z } from "zod"
import type { DesignSettings, Ink, OfferedFont } from "./design"
import { DEFAULT_DESIGN as D } from "./design-defaults"

const name = z.string().trim().min(1).max(60)
const ink = z.object({ name, hex: z.string().regex(/^#[0-9a-f]{6}$/i).transform((hex) => hex.toUpperCase()) })
const font = z.object({ id: z.string().min(1).max(60), name, on: z.boolean() })

/** The entries that make sense, each once; the usual ones when none does */
function list<T>(entry: z.ZodType<T>, idOf: (item: T) => string, usual: T[], usable: (items: T[]) => boolean) {
  return z
    .array(z.unknown())
    .transform((raw) => {
      const found = new Map<string, T>()
      for (const one of raw.slice(0, 50)) {
        const { data } = entry.safeParse(one)
        if (data && !found.has(idOf(data))) found.set(idOf(data), data)
      }
      const items = [...found.values()]
      return usable(items) ? items : usual
    })
    .catch(usual)
}

const design = z.object({
  inks: list<Ink>(ink, (i) => i.hex, D.inks, (inks) => inks.length > 0),
  fonts: list<OfferedFont>(font, (f) => f.id, D.fonts, (fonts) => fonts.some((f) => f.on)),
  default_font: z.string().catch(D.defaultFont),
  product_id: z.string().min(1).nullable().catch(null),
  home_colors: z.number().int().min(1).max(50).catch(D.homeColors),
})

/** Each part falls back by itself. A backend that does not know these settings yet gets the usual ones */
export function readDesign(raw: unknown): DesignSettings {
  const { data } = design.safeParse(raw)
  if (!data) return D
  return { inks: data.inks, fonts: data.fonts, defaultFont: data.default_font, productId: data.product_id, homeColors: data.home_colors }
}
