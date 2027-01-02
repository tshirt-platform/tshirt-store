import { z } from "zod"
import { DEFAULT_COLORS } from "./colors"
import { DEFAULT_SITE } from "./defaults"
import { readDesign } from "./design-schema"
import { safeHref, sitePicture } from "./links"
import { CONTACT_FIELDS, type Contact, type ContentPage, type HomeSection, type MenuItem, type PageLink, type Site } from "./types"

/** Each field falls back by itself: one that cannot be used must not take the others with it */
const words = (fallback = "", most = 2000) => z.string().trim().max(most).catch(fallback)
const named = (fallback: string) => z.string().trim().min(1).max(300).catch(fallback)
const color = (fallback: string) => z.string().regex(/^#[0-9a-f]{6}$/i).transform((c) => c.toLowerCase()).catch(fallback)
const picture = z.unknown().transform(sitePicture)
/** A list without the items that make no sense */
const items = <T>(read: (raw: unknown) => T | null, most = 100) =>
  z.array(z.unknown()).transform((raw) => raw.slice(0, most).flatMap((r): T[] => {
    const item = read(r)
    return item === null ? [] : [item]
  }))

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/)
export const isSlug = (value: string): boolean => slug.safeParse(value).success

function readMenuItem(raw: unknown): MenuItem | null {
  const parsed = z.object({ label: z.string().trim().min(1).max(80), href: z.unknown() }).safeParse(raw)
  const href = parsed.success ? safeHref(parsed.data.href) : null
  return parsed.success && href ? { label: parsed.data.label, href } : null
}

const base = { id: z.string().regex(/^[\w-]{1,64}$/), visible: z.boolean().catch(true) }
const step = z.object({ title: named("…"), text: words() })
const section = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("hero"), title: named("…"), label: words(), example: words(), button: named("OK") }),
  z.object({ ...base, type: z.enum(["products", "templates", "on_people", "prices"]), title: named("…"), note: words() }),
  // Each step has its own 3D scene, so there are six or the section is not understood
  z.object({ ...base, type: z.literal("process"), title: named("…"), note: words(), steps: z.array(step).length(6) }),
  z.object({
    ...base,
    type: z.literal("questions"),
    title: named("…"),
    items: items((raw) => z.object({ question: z.string().trim().min(1), answer: z.string().trim() }).safeParse(raw).data ?? null),
  }),
  z.object({ ...base, type: z.literal("closing"), title: named("…"), button: named("OK") }),
  z.object({ ...base, type: z.literal("custom"), title: words(), body: words("", 50_000), image_url: picture, button_label: words(), button_href: z.unknown() }),
])

function readSection(raw: unknown): HomeSection | null {
  const parsed = section.safeParse(raw)
  if (!parsed.success) return null
  if (parsed.data.type !== "custom") return parsed.data
  const { image_url, button_label, button_href, ...rest } = parsed.data
  return { ...rest, image: image_url, button: readMenuItem({ label: button_label, href: button_href }) }
}

/** The built-in parts exist once: a second one would repeat the anchors of the first */
function onceEach(sections: HomeSection[]): HomeSection[] {
  const seen = new Set<string>()
  return sections.filter((s) => {
    const key = s.type === "custom" ? `custom ${s.id}` : s.type
    return !seen.has(key) && seen.add(key)
  })
}

function readPageLink(raw: unknown): PageLink | null {
  const parsed = z.object({ slug, title: z.string().trim().min(1), in_footer: z.boolean().catch(false) }).safeParse(raw)
  return parsed.success ? { slug: parsed.data.slug, title: parsed.data.title, inFooter: parsed.data.in_footer } : null
}

const contact = z.object(Object.fromEntries(CONTACT_FIELDS.map((f) => [f, words("", 500)]))).transform((c) => c as Contact)
const days = z.number().int().min(0).max(365)
const D = DEFAULT_SITE

const site = z.object({
  brand: z.object({
    name: named(D.brand.name),
    tagline: words(),
    logo_url: picture,
    favicon_url: picture,
    share_image_url: picture,
    colors: z.object({
      ink: color(DEFAULT_COLORS.ink),
      accent: color(DEFAULT_COLORS.accent),
      leaf: color(DEFAULT_COLORS.leaf),
      sun: color(DEFAULT_COLORS.sun),
      background: color(DEFAULT_COLORS.background),
    }).catch(DEFAULT_COLORS),
    heading_font: words(D.brand.headingFont),
  }).transform(({ logo_url, favicon_url, share_image_url, heading_font, ...rest }) => ({ ...rest, logo: logo_url, favicon: favicon_url, shareImage: share_image_url, headingFont: heading_font })).catch(D.brand),
  status: z.object({ open: z.boolean().catch(true), notice: words() }).catch(D.status),
  announcement: z.object({ text: z.string().trim().min(1).max(500), link_label: z.unknown(), link_href: z.unknown() })
    .transform((a) => ({ text: a.text, link: readMenuItem({ label: a.link_label, href: a.link_href }) })).nullable().catch(null),
  contact: contact.catch(D.contact),
  seo: z.object({ title: words(), description: words() }).catch(D.seo),
  menus: z.object({
    header: items(readMenuItem).catch(D.menus.header),
    footer: items(readMenuItem).catch(D.menus.footer),
  }).catch(D.menus),
  delivery: z.object({ min_days: days, max_days: days }).transform((d) => ({ min: Math.min(d.min_days, d.max_days), max: Math.max(d.min_days, d.max_days) })).nullable().catch(null),
  selling: z.object({
    max_quantity: z.number().int().min(1).max(100_000).catch(D.selling.maxQuantity),
    per_page: z.number().int().min(1).max(200).catch(D.selling.perPage),
    second_side_fee: z.number().int().min(0).catch(D.selling.secondSideFee),
    name_fee: z.number().int().min(0).catch(D.selling.nameFee),
    max_group: z.number().int().min(2).max(500).catch(D.selling.maxGroup),
    group_deposit_from: z.number().int().min(0).catch(D.selling.groupDepositFrom),
  }).transform((s) => ({
    maxQuantity: s.max_quantity, perPage: s.per_page, secondSideFee: s.second_side_fee, nameFee: s.name_fee,
    maxGroup: s.max_group, groupDepositFrom: s.group_deposit_from,
  })).catch(D.selling),
  home: z.object({ sections: items(readSection).transform(onceEach) }).transform((h) => h.sections).catch(D.sections),
  design: z.unknown().transform(readDesign),
  texts: z.record(z.string(), z.unknown()).transform((t) => Object.fromEntries(Object.entries(t).filter((e): e is [string, string] => typeof e[1] === "string"))).catch({}),
  pages: items(readPageLink, 500).catch([]),
})

/** Reads the backend's answer. Throws only when there is no site in it at all */
export function readSite(body: unknown): Site {
  const { home, ...rest } = z.object({ site }).parse(body).site
  return { ...rest, sections: home }
}

const page = z.object({
  slug,
  title: z.string().trim().min(1),
  body: z.string(),
  seo_title: z.string().trim().nullish(),
  seo_description: z.string().trim().nullish(),
  updated_at: z.string().nullish(),
})

export function readPage(body: unknown): ContentPage {
  const p = z.object({ page }).parse(body).page
  return { slug: p.slug, title: p.title, body: p.body, seoTitle: p.seo_title ?? "", seoDescription: p.seo_description ?? "", updatedAt: p.updated_at ?? null }
}
