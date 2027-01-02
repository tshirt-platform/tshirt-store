import type { MetadataRoute } from "next"
import { absoluteUrl } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/api/site-files/"], disallow: ["/api/", "/cart", "/checkout", "/orders", "/design/", "/group/", "/template-preview"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  }
}
