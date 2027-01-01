import { serializeJsonLd } from "@/lib/seo"

/** Structured data for search engines. Whatever stands in it, it cannot end its own tag */
export const JsonLd = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
