import { Suspense } from "react"
import { JsonLd } from "@/components/common/JsonLd"
import { ShopFooter, ShopHeader } from "@/components/landing/Chrome"
import { OutsideEditor } from "@/components/landing/EditorGate"
import { AnnouncementBar } from "@/components/site/AnnouncementBar"
import { ClosedBar } from "@/components/site/ClosedShop"
import { organizationJsonLd } from "@/lib/seo"
import { getSite } from "@/lib/site/site"

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite()
  return (
    <>
      <JsonLd data={organizationJsonLd(site)} />
      <OutsideEditor>
        <ClosedBar />
        <AnnouncementBar />
        <Suspense fallback={<ShopHeader templates />}>
          <ShopHeader />
        </Suspense>
      </OutsideEditor>
      <main className="flex-1">{children}</main>
      <OutsideEditor>
        <Suspense fallback={<ShopFooter templates />}>
          <ShopFooter />
        </Suspense>
      </OutsideEditor>
    </>
  )
}
