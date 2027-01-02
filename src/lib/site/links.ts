import type { Contact, HomeSection, MenuItem, Site } from "./types"

/** Where each part of the home page can be linked to */
const ANCHORS: Record<Exclude<HomeSection["type"], "custom">, string> = {
  hero: "thu-chu",
  on_people: "mac-thu",
  products: "san-pham",
  templates: "mau",
  process: "cach-in",
  prices: "gia",
  questions: "faq",
  closing: "bat-dau",
}
export const anchorOf = (section: Pick<HomeSection, "id" | "type">): string => (section.type === "custom" ? section.id : ANCHORS[section.type])

/** An address somebody typed in the admin, if it is one a link may have: a path, a part of a page, or a safe scheme */
export function safeHref(raw: unknown): string | null {
  if (typeof raw !== "string") return null
  const href = raw.trim()
  // Browsers drop tabs and line breaks inside an address and read "\" as "/", which would make another address of it
  if (!href || /[\u0000-\u001f\u007f\\]/.test(href)) return null
  if (/^[/#]/.test(href)) return href.startsWith("//") ? null : href
  return /^(https?:\/\/|mailto:|tel:)[^\s]+$/i.test(href) ? href : null
}

/** An uploaded picture of the shop, from this site's own address; null for anything else */
export function sitePicture(url: unknown): string | null {
  const name = typeof url === "string" ? /\/site-files\/([\w-]{1,128}\.[a-z0-9]{2,5})$/i.exec(url)?.[1] : undefined
  return name ? `/api/site-files/${name}` : null
}

/** The links of a menu that lead somewhere: not to a part of the home page that is hidden, nor to a page taken down */
export function liveLinks(links: MenuItem[], site: Pick<Site, "sections" | "pages">, templates: boolean): MenuItem[] {
  const shown = site.sections.filter((s) => s.visible && (s.type !== "templates" || templates)).map(anchorOf)
  return links.filter(({ href }) => {
    if (href.startsWith("/#")) return shown.includes(href.slice(2))
    const slug = /^\/trang\/([^/?#]+)/.exec(href)?.[1]
    return slug === undefined || site.pages.some((p) => p.slug === slug)
  })
}

/** What the shop announces, without a link that leads nowhere just now */
export const liveAnnouncement = ({ announcement: bar, ...site }: Pick<Site, "announcement" | "sections" | "pages">) =>
  bar && { ...bar, link: bar.link && (liveLinks([bar.link], site, true)[0] ?? null) }

const PROFILE = { facebook: "https://www.facebook.com/", instagram: "https://www.instagram.com/", tiktok: "https://www.tiktok.com/@", zalo: "https://zalo.me/" }

/** The shop may write a whole address, a name with or without @, or for Zalo a phone number */
function profile(kind: keyof typeof PROFILE, written: string): string | null {
  const value = written.trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value)) return safeHref(value)
  if (value.includes("/")) return safeHref(`https://${value}`)
  const name = kind === "zalo" ? value.replace(/[\s.()-]/g, "").replace(/^\+?84(?=\d{9}$)/, "0") : value.replace(/^@/, "")
  return /^[\w.-]+$/.test(name) ? PROFILE[kind] + name : null
}

export const SOCIALS = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["zalo", "Zalo"]] as const

export const socialLinks = (contact: Contact): { label: string; href: string }[] =>
  SOCIALS.flatMap(([kind, label]) => {
    const href = profile(kind, contact[kind])
    return href ? [{ label, href }] : []
  })

export const phoneHref = (phone: string): string => `tel:${phone.replace(/[^\d+]/g, "")}`
