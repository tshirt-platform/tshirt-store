"use client"

import { usePathname } from "next/navigation"

/** The design editor fills the whole screen and brings its own bar, so the site's own is left out there */
export function OutsideEditor({ children }: { children: React.ReactNode }) {
  return usePathname()?.startsWith("/design/") ? null : children
}
