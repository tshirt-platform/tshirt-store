import {
  Baloo_2,
  Be_Vietnam_Pro,
  Big_Shoulders,
  Bungee,
  Dancing_Script,
  Inter,
  Lobster,
  Oswald,
  Pacifico,
  Playfair_Display,
  Saira_Stencil_One,
} from "next/font/google"
import { within } from "@/lib/abort"
import { designSettings } from "@/lib/site/design"

// next/font needs one literal call per font. Files are only fetched when a font is first drawn.
const bigShoulders = Big_Shoulders({ subsets: ["vietnamese"], preload: false })
const oswald = Oswald({ subsets: ["vietnamese"], preload: false })
const beVietnam = Be_Vietnam_Pro({ subsets: ["vietnamese"], weight: ["600"], preload: false })
const baloo = Baloo_2({ subsets: ["vietnamese"], preload: false })
const bungee = Bungee({ subsets: ["vietnamese"], weight: "400", preload: false })
const stencil = Saira_Stencil_One({ subsets: ["vietnamese"], weight: "400", preload: false })
const playfair = Playfair_Display({ subsets: ["vietnamese"], preload: false })
const lobster = Lobster({ subsets: ["vietnamese"], weight: "400", preload: false })
const pacifico = Pacifico({ subsets: ["vietnamese"], weight: "400", preload: false })
const dancing = Dancing_Script({ subsets: ["vietnamese"], preload: false })

// Not offered any more, but designs saved by the first editor are set in it
const inter = Inter({ subsets: ["latin", "vietnamese"], preload: false })

/** The name the browser knows a font by; it is also what saved scenes store */
const nameOf = (font: { style: { fontFamily: string } }) => font.style.fontFamily.split(",")[0].replace(/['"]/g, "")

export interface DesignFont {
  family: string
  weight: number
  /** What templates and the shop's settings call it, here and in the backend. Never changed; customers read `name` */
  label: string
}

/** Every font there is to print with. All of them have Vietnamese letters. A shop chooses which it offers */
export const DESIGN_FONTS: DesignFont[] = [
  { family: nameOf(bigShoulders), weight: 850, label: "Áp phích" },
  { family: nameOf(oswald), weight: 600, label: "Cao" },
  { family: nameOf(beVietnam), weight: 600, label: "Gọn" },
  { family: nameOf(baloo), weight: 700, label: "Tròn" },
  { family: nameOf(bungee), weight: 400, label: "Khối" },
  { family: nameOf(stencil), weight: 400, label: "Khuôn" },
  { family: nameOf(playfair), weight: 800, label: "Cổ điển" },
  { family: nameOf(lobster), weight: 400, label: "Bảng hiệu" },
  { family: nameOf(pacifico), weight: 400, label: "Cọ" },
  { family: nameOf(dancing), weight: 700, label: "Viết tay" },
]

export type NamedFont = DesignFont & { name: string }

/** What the customer chooses from, in the shop's order and by the shop's names. `inUse` is there too if no longer offered */
export function offeredFonts(inUse?: string): NamedFont[] {
  const named = designSettings().fonts.flatMap(({ id, name, on }) => {
    const font = DESIGN_FONTS.find((f) => f.label === id)
    return font && (on || font.family === inUse) ? [{ ...font, name, on }] : []
  })
  return named.some((f) => f.on) ? named : DESIGN_FONTS.map((f) => ({ ...f, name: f.label }))
}

/** For new words */
export function defaultFont(): DesignFont {
  const offered = offeredFonts()
  return offered.find((f) => f.label === designSettings().defaultFont) ?? offered[0]
}

/** Fonts only old designs use. Naming one here keeps its files in the build */
export const RETIRED_FONTS = [nameOf(inter)]

const EVERY_ACCENT = "Aăâđêôơư ÁẮẤẾỐỚỨ ạậệộợự 0123"

const PATIENCE_MS = 12_000

async function fetchFont(family: string, weight: number | string): Promise<void> {
  const font = `${weight} 40px "${family}"`
  if (document.fonts.check(font, EVERY_ACCENT)) return
  await within(document.fonts.load(font, EVERY_ACCENT), PATIENCE_MS, `The font ${family} did not arrive`)
  const { cache } = await import("fabric")
  cache.clearFontCache(family)
}

/**
 * Waits for a font before text is measured with it: measured in a stand-in, the text would keep the
 * wrong size. Fabric also remembers letter widths, so those are dropped once the real font is there.
 */
export async function loadDesignFont(family: string, weight: number | string = 400): Promise<void> {
  // Offline, the browser's own font stands in
  await fetchFont(family, weight).catch(() => undefined)
}

/** Loads the fonts a saved scene uses. `strict`: fails when one of them does not come */
export async function loadSceneFonts(json: string, strict = false): Promise<void> {
  const { objects = [] } = JSON.parse(json) as { objects?: { fontFamily?: string; fontWeight?: number | string }[] }
  await Promise.all(objects.flatMap((o) => (o.fontFamily ? [(strict ? fetchFont : loadDesignFont)(o.fontFamily, o.fontWeight ?? 400)] : [])))
}
