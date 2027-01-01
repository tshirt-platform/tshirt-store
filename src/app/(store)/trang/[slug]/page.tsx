import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Markdown } from "@/components/common/Markdown"
import { summaryOf } from "@/lib/markdown/summary"
import { HEADING, headingSize } from "@/lib/site/fit-text"
import { pageMetadata } from "@/lib/site/metadata"
import { isSlug } from "@/lib/site/schema"
import { getPage, getSite } from "@/lib/site/site"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

type Props = { params: Promise<{ slug: string }> }

/** With the shop's texts, which every page waits for */
const find = async ({ params }: Props) => {
  const { slug } = await params
  const [page] = await Promise.all([isSlug(slug) ? getPage(slug) : null, getSite()])
  return page
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = await find(props)
  if (!page) return { title: t("notFound.title") }
  return pageMetadata({ title: page.seoTitle || page.title, description: page.seoDescription || summaryOf(page.body), path: `/trang/${page.slug}` })
}

/** A page the shop wrote: its policies, how to reach it, who it is */
export default async function ContentPage(props: Props) {
  const page = await find(props)
  if (!page) notFound()
  return (
    <article>
      <header className="border-b-[2.5px] border-ink bg-sun px-4 pt-8 pb-7 lg:px-8 lg:pt-14 lg:pb-9">
        <h1 className={cn("display wrap-anywhere", headingSize(page.title, HEADING))}>{page.title}</h1>
      </header>
      <div className="px-4 py-10 lg:px-8 lg:py-16">
        <Markdown source={page.body} className="max-w-[68ch]" />
      </div>
    </article>
  )
}
