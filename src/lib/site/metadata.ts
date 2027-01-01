import type { Metadata } from "next"
import { getSite } from "./site"

interface PageWords {
  title: string
  description?: string
  /** The page's address without what does not make it another page */
  path?: string
  images?: { url: string; alt?: string; width?: number; height?: number }[]
  /** For the start page, whose title stands by itself */
  whole?: boolean
}

/** Metadata of a page. Next replaces a layout's `openGraph` as a whole, so each page needs all of it */
export async function pageMetadata({ title, description, path, images, whole = false }: PageWords): Promise<Metadata> {
  const { brand } = await getSite()
  const shown = images ?? (brand.shareImage ? [{ url: brand.shareImage, alt: brand.name }] : undefined)
  return {
    title: whole ? { absolute: title } : title,
    ...(description ? { description } : {}),
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: { siteName: brand.name, locale: "vi_VN", type: "website", title, ...(description ? { description } : {}), ...(path ? { url: path } : {}), ...(shown ? { images: shown } : {}) },
  }
}

/** For what is personal to the visitor or an app screen, and so nothing for search engines to list */
export const privateMetadata = (title: string): Metadata => ({ title, robots: { index: false, follow: false } })
