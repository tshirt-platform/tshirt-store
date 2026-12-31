import type { Metadata } from "next"
import { connection } from "next/server"
import { Closing } from "@/components/home/Closing"
import { PriceList } from "@/components/home/PriceList"
import { Process } from "@/components/home/Process"
import { Questions } from "@/components/home/Questions"
import { TemplateRope } from "@/components/home/TemplateRope"
import { TryWords } from "@/components/home/TryWords"
import { getCatalog, showpiece } from "@/lib/product/catalog"
import { templatesFor } from "@/lib/templates/list"

const title = "TShirt Studio: nghĩ ra câu gì, mặc câu đó"
const description = "Gõ một câu, xem nó trên áo thật, rồi tự sửa chữ, ảnh và màu áo ngay trên trình duyệt."

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: { title, description, type: "website" },
}

/** The editor lists them all */
const ON_THE_ROPE = 16

export default async function HomePage() {
  await connection()
  // The page still says what it has to say while the shop's server is away
  const catalog = await getCatalog().catch(() => [])
  const shirt = showpiece(catalog)
  const templates = await templatesFor(shirt?.id)
  return (
    <>
      <TryWords shirt={shirt} />
      <TemplateRope templates={templates.slice(0, ON_THE_ROPE)} product={shirt} />
      <Process />
      <PriceList catalog={catalog} />
      <Questions />
      <Closing />
    </>
  )
}
