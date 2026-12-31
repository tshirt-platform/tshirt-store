import type { MetadataRoute } from "next"
import { absoluteUrl } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/cart", "/checkout", "/orders", "/design/", "/template-preview"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  }
}
