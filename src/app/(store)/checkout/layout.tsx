import type { Metadata } from "next"
import { privateMetadata } from "@/lib/site/metadata"
import { getSite } from "@/lib/site/site"
import { t } from "@/lib/texts"

export async function generateMetadata(): Promise<Metadata> {
  await getSite()
  return privateMetadata(t("meta.checkout"))
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
