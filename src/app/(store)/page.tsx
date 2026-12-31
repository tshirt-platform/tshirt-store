import type { Metadata } from "next"
import { Suspense } from "react"
import { connection } from "next/server"
import { Closing } from "@/components/home/Closing"
import { PriceList } from "@/components/home/PriceList"
import { Process } from "@/components/home/Process"
import { Questions } from "@/components/home/Questions"
import { ShopWindow } from "@/components/home/ShopWindow"
import { TemplateRope } from "@/components/home/TemplateRope"
import { heroShirt, TemplatesOn } from "@/components/home/TemplatesOn"
import { TryWords } from "@/components/home/TryWords"
import { recentCatalog } from "@/lib/product/catalog"

const title = "TShirt Studio: nghĩ ra câu gì, mặc câu đó"
const description = "Gõ một câu, xem nó trên áo thật, rồi tự sửa chữ, ảnh và màu áo ngay trên trình duyệt."

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: { title, description, type: "website" },
}

export default async function HomePage() {
  await connection()
  // The page still says what it has to say while the shop's server is away
  const catalog = recentCatalog().catch(() => [])
  return (
    <>
      <TryWords coming={catalog.then(heroShirt)} />
      <Suspense>
        <ShopWindow coming={catalog} />
      </Suspense>
      <Suspense fallback={<TemplateRope productId={null} />}>
        <TemplatesOn coming={catalog} />
      </Suspense>
      <Process />
      <Suspense>
        <PriceList coming={catalog} />
      </Suspense>
      <Questions />
      <Closing />
    </>
  )
}
