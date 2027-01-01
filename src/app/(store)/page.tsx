import type { Metadata } from "next"
import { heroShirt } from "@/components/home/TemplatesOn"
import { HomeSections } from "@/components/home/HomeSections"
import { TryOn } from "@/components/home/TryOn"
import { MAX_WORDS_LENGTH } from "@/lib/design/words"
import { recentCatalog } from "@/lib/product/catalog"
import { pageMetadata } from "@/lib/site/metadata"
import { getSite } from "@/lib/site/site"

export async function generateMetadata(): Promise<Metadata> {
  const { brand, seo } = await getSite()
  return pageMetadata({ title: seo.title || brand.name, description: seo.description || brand.tagline, path: "/", whole: true })
}

export default async function HomePage() {
  const { sections } = await getSite()
  // The page still says what it has to say while the shop's server is away
  const catalog = recentCatalog().catch(() => [])
  const hero = sections.find((s) => s.type === "hero")
  return (
    <TryOn coming={catalog.then(heroShirt)} words={(hero?.example ?? "").slice(0, MAX_WORDS_LENGTH)}>
      <HomeSections sections={sections} coming={catalog} />
    </TryOn>
  )
}
