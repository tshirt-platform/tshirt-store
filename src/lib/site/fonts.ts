import { Baloo_2, Be_Vietnam_Pro, Big_Shoulders, Bungee, Lobster, Oswald, Playfair_Display } from "next/font/google"

// next/font needs one literal call per font, each at the top of a module
const body = Be_Vietnam_Pro({ variable: "--font-body", subsets: ["latin", "vietnamese"], weight: ["400", "600"] })
/** Also what the words on the home page are printed in, whatever the headings are set in */
const bigShoulders = Big_Shoulders({ variable: "--font-display", subsets: ["latin", "vietnamese"] })
// Their files are only fetched by a shop that chose them
const oswald = Oswald({ subsets: ["latin", "vietnamese"], preload: false })
const beVietnam = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["800"], preload: false })
const baloo = Baloo_2({ subsets: ["latin", "vietnamese"], preload: false })
const playfair = Playfair_Display({ subsets: ["latin", "vietnamese"], preload: false })
const bungee = Bungee({ subsets: ["latin", "vietnamese"], weight: "400", preload: false })
const lobster = Lobster({ subsets: ["latin", "vietnamese"], weight: "400", preload: false })

interface HeadingFont {
  family: string
  weight: number
  /**
   * The headings are laid out for a narrow font. `font-size-adjust` draws a wider one smaller, so that as many
   * letters fit in a line: the height of its small letters for a font size of 1.
   */
  adjust: number | "none"
}

const of = (font: { style: { fontFamily: string } }, weight: number, adjust: number | "none"): HeadingFont => ({ family: font.style.fontFamily, weight, adjust })

/** What the headings can be set in. The ids are those of tshirt-backend; all of them have Vietnamese letters */
const HEADING_FONTS = {
  "big-shoulders": of(bigShoulders, 850, "none"),
  oswald: of(oswald, 700, 0.5),
  "be-vietnam-pro": of(beVietnam, 800, 0.36),
  "baloo-2": of(baloo, 800, 0.36),
  "playfair-display": of(playfair, 800, 0.36),
  bungee: of(bungee, 400, 0.35),
  lobster: of(lobster, 400, 0.4),
} satisfies Record<string, HeadingFont>

const isHeadingFont = (id: string): id is keyof typeof HEADING_FONTS => Object.hasOwn(HEADING_FONTS, id)

export const fontClasses = `${body.variable} ${bigShoulders.variable}`

/** For the style of <html> */
export function headingVariables(id: string): Record<`--${string}`, string> {
  const font = HEADING_FONTS[isHeadingFont(id) ? id : "big-shoulders"]
  return {
    "--heading-family": font.family,
    "--heading-weight": String(font.weight),
    "--heading-adjust": String(font.adjust),
    ...(font.adjust !== "none" && { "--heading-space": "0.06em" }),
    // Capitals of a joined-up script cannot be read next to each other
    ...(id === "lobster" && { "--heading-case": "none" }),
  }
}
