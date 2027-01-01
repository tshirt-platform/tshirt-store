import type { Metadata } from "next"
import { NotFoundView } from "@/components/common/NotFoundView"
import { getSite } from "@/lib/site/site"
import { t } from "@/lib/texts"

/** A page that calls notFound() is answered with this title and not with its own */
export async function generateMetadata(): Promise<Metadata> {
  await getSite()
  return { title: t("notFound.title") }
}

export default async function StoreNotFound() {
  await getSite()
  return <NotFoundView />
}
