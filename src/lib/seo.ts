import { env } from "@/lib/env"
import { socialLinks } from "@/lib/site/links"
import type { Site } from "@/lib/site/types"

export function absoluteUrl(path: string): string {
  return new URL(path, env.NEXT_PUBLIC_STORE_URL).toString()
}

interface ProductForSchema {
  id: string
  title: string
  description?: string | null
  thumbnail?: string | null
  images?: { url: string }[] | null
  material?: string | null
  colors?: string[]
  /** Nothing of it can be ordered now */
  soldOut?: boolean
  variants?: { calculated_price?: { calculated_amount?: number | null } | null }[] | null
}

/**
 * The product lying flat on the shop's own colour, for links shared in a chat. Outside /api/, which robots.txt closes
 * to those who fetch it. In this colour, or the one its page starts with. `ground` only makes it another address once
 * the shop changes its colour: chat apps keep a picture for weeks
 */
export function sharePicturePath(productId: string, color?: string, ground?: string): string {
  const query = new URLSearchParams({ ...(color ? { color } : {}), ...(ground ? { ground: ground.slice(1) } : {}) }).toString()
  return `/share-picture/${encodeURIComponent(productId)}${query && `?${query}`}`
}

/** Who the shop is, as far as it says so itself */
export function organizationJsonLd({ brand, contact }: Pick<Site, "brand" | "contact">) {
  const profiles = socialLinks(contact).map((s) => s.href)
  const given = { ...(contact.phone ? { telephone: contact.phone } : {}), ...(contact.email ? { email: contact.email } : {}) }
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brand.name,
    url: absoluteUrl("/"),
    ...(brand.logo ? { logo: absoluteUrl(brand.logo) } : {}),
    ...(brand.tagline ? { slogan: brand.tagline } : {}),
    ...(contact.company ? { legalName: contact.company } : {}),
    ...(contact.tax_code ? { taxID: contact.tax_code } : {}),
    ...(contact.address ? { address: contact.address } : {}),
    ...given,
    ...(Object.keys(given).length > 0 ? { contactPoint: { "@type": "ContactPoint", contactType: "customer service", ...given } } : {}),
    ...(profiles.length > 0 ? { sameAs: profiles } : {}),
  }
}

/** The way back to the shop, as search results show it */
export const breadcrumbJsonLd = (steps: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: steps.map(({ name, path }, i) => ({ "@type": "ListItem", position: i + 1, name, item: absoluteUrl(path) })),
})

/** schema.org Product for search results: one price, or a range when the variants differ */
export function productJsonLd(product: ProductForSchema, currency = "VND") {
  const prices = (product.variants ?? [])
    .map((v) => v.calculated_price?.calculated_amount)
    .filter((n): n is number => typeof n === "number")
  const images = [product.thumbnail, ...(product.images ?? []).map((i) => i.url)].filter((u): u is string => !!u)
  const url = absoluteUrl(`/products/${product.id}`)

  const low = prices.length ? Math.min(...prices) : null
  const high = prices.length ? Math.max(...prices) : null
  const availability = `https://schema.org/${product.soldOut ? "OutOfStock" : "InStock"}`

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    ...(product.description ? { description: product.description } : {}),
    ...(images.length ? { image: [...new Set(images)] } : {}),
    url,
    ...(product.material ? { material: product.material } : {}),
    ...(product.colors?.length ? { color: product.colors.join(", ") } : {}),
    ...(low === null
      ? {}
      : {
          offers:
            low === high
              ? { "@type": "Offer", url, price: low, priceCurrency: currency, availability }
              : {
                  "@type": "AggregateOffer",
                  url,
                  lowPrice: low,
                  highPrice: high,
                  priceCurrency: currency,
                  offerCount: prices.length,
                  availability,
                },
        }),
  }
}

/** JSON for a <script type="application/ld+json">: "<" is escaped so a product title cannot close the tag */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
