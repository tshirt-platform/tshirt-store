import type { DesignSettings } from "./design"
import type { Selling } from "./selling"

export interface BrandColors {
  ink: string
  accent: string
  leaf: string
  sun: string
  background: string
}

export interface MenuItem {
  label: string
  href: string
}

/** Pictures are addresses on this site, see `sitePicture` */
export interface Brand {
  name: string
  tagline: string
  logo: string | null
  favicon: string | null
  shareImage: string | null
  colors: BrandColors
  headingFont: string
}

export interface ShopStatus {
  open: boolean
  notice: string
}

/** The bar above the pages. The backend only sends it while it is to be seen */
export interface Announcement {
  text: string
  link: MenuItem | null
}

export const CONTACT_FIELDS = ["phone", "email", "zalo", "facebook", "instagram", "tiktok", "address", "hours", "company", "tax_code"] as const
export type Contact = Record<(typeof CONTACT_FIELDS)[number], string>

interface SectionBase<T extends string> {
  id: string
  type: T
  visible: boolean
}
export type HeroSection = SectionBase<"hero"> & { title: string; label: string; example: string; button: string }
export type TitledSection = SectionBase<"products" | "templates" | "on_people" | "prices"> & { title: string; note: string }
export type ProcessSection = SectionBase<"process"> & { title: string; note: string; steps: { title: string; text: string }[] }
export type QuestionsSection = SectionBase<"questions"> & { title: string; items: { question: string; answer: string }[] }
export type ClosingSection = SectionBase<"closing"> & { title: string; button: string }
export type CustomSection = SectionBase<"custom"> & { title: string; body: string; image: string | null; button: MenuItem | null }
export type HomeSection = HeroSection | TitledSection | ProcessSection | QuestionsSection | ClosingSection | CustomSection

export interface PageLink {
  slug: string
  title: string
  inFooter: boolean
}

export interface ContentPage {
  slug: string
  title: string
  /** Markdown */
  body: string
  seoTitle: string
  seoDescription: string
  updatedAt: string | null
}

/** Everything the shop decides about its site */
export interface Site {
  brand: Brand
  status: ShopStatus
  announcement: Announcement | null
  contact: Contact
  seo: { title: string; description: string }
  menus: { header: MenuItem[]; footer: MenuItem[] }
  /** Working days until the shirt arrives; null when the shop promises none */
  delivery: { min: number; max: number } | null
  selling: Selling & { perPage: number }
  sections: HomeSection[]
  design: DesignSettings
  /** Raw overrides of interface texts; lib/texts decides which are usable */
  texts: Record<string, string>
  pages: PageLink[]
}
