"use client"

import { SiteLink } from "@/components/common/SiteLink"
import { t } from "@/lib/texts"
import { useAnnouncement, useShopStatus } from "./SiteProvider"

/** Above every page while the shop has something to tell. What it says about being closed comes first */
export function AnnouncementBar() {
  const { open } = useShopStatus()
  const bar = useAnnouncement()
  if (!open || !bar) return null
  return (
    <aside aria-label={t("announcement.label")} className="border-b-[2.5px] border-ink bg-sun px-4 py-2 text-center font-semibold text-pretty wrap-anywhere lg:px-8">
      {bar.text}
      {bar.link && <> <SiteLink href={bar.link.href} className="inline-block py-1 underline decoration-2 underline-offset-4 hover:no-underline">{bar.link.label}</SiteLink></>}
    </aside>
  )
}
