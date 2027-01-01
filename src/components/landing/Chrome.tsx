import { recentCatalog } from "@/lib/product/catalog"
import { liveLinks } from "@/lib/site/links"
import { getSite } from "@/lib/site/site"
import { ropeOf } from "@/lib/templates/rope"
import { Footer } from "./Footer"
import { Header } from "./Header"

/** Whether the menus' link to the ready-made designs leads anywhere. Asked per visit, as the shop can change it */
const hasTemplates = async (): Promise<boolean> => (await ropeOf(recentCatalog().catch(() => []))).templates.length > 0

/** The header as it is while that is not known yet, or with the answer */
export async function ShopHeader({ templates }: { templates?: boolean }) {
  const site = await getSite()
  const { name, logo } = site.brand
  return <Header mark={{ name, logo }} links={liveLinks(site.menus.header, site, templates ?? (await hasTemplates()))} />
}

export async function ShopFooter({ templates }: { templates?: boolean }) {
  const site = await getSite()
  return <Footer site={site} templates={templates ?? (await hasTemplates())} />
}
