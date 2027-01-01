import type { Metadata } from "next"
import { TemplatePreview } from "@/components/template-preview/TemplatePreview"
import { env } from "@/lib/env"
import { privateMetadata } from "@/lib/site/metadata"
import { getSite } from "@/lib/site/site"
import { adminOrigins } from "@/lib/templates/admin-origins"

export const metadata: Metadata = privateMetadata("Xem thử mẫu")

/** Not linked from anywhere: the admin page "Mẫu thiết kế" shows it in a frame. next.config.ts lets no other site do so */
export default async function TemplatePreviewPage() {
  await getSite()
  return <TemplatePreview origins={adminOrigins(env.NEXT_PUBLIC_MEDUSA_URL, env.NEXT_PUBLIC_ADMIN_ORIGINS)} />
}
