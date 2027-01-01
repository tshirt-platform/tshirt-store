import type { Metadata } from "next"
import { NotFoundView } from "@/components/common/NotFoundView"
import { ShopFooter, ShopHeader } from "@/components/landing/Chrome"
import { ClosedBar } from "@/components/site/ClosedShop"
import { getSite } from "@/lib/site/site"
import { t } from "@/lib/texts"

export async function generateMetadata(): Promise<Metadata> {
  await getSite()
  return { title: t("notFound.title") }
}

// Addresses that match no route are answered outside the (store) layout, so it draws the page chrome itself
export default async function NotFound() {
  await getSite()
  return (
    <>
      <ClosedBar />
      <ShopHeader />
      <main className="flex-1">
        <NotFoundView />
      </main>
      <ShopFooter />
    </>
  )
}
