import type { Metadata } from "next"
import { SiteProvider } from "@/components/site/SiteProvider"
import { Toaster } from "@/components/ui/sonner"
import { env } from "@/lib/env"
import { fontClasses, headingVariables } from "@/lib/site/fonts"
import { liveAnnouncement } from "@/lib/site/links"
import { pageMetadata } from "@/lib/site/metadata"
import { cssVariables, paletteOf } from "@/lib/site/palette"
import { getSite } from "@/lib/site/site"
import { usableOverrides } from "@/lib/texts/overrides"
import "./globals.css"

export async function generateMetadata(): Promise<Metadata> {
  const { brand, seo } = await getSite()
  const title = seo.title || brand.name
  return {
    ...(await pageMetadata({ title, description: seo.description || brand.tagline })),
    // Relative image and canonical addresses in every page's metadata resolve against this
    metadataBase: new URL(env.NEXT_PUBLIC_STORE_URL),
    applicationName: brand.name,
    icons: { icon: brand.favicon ?? "/shop-icon" },
    twitter: { card: "summary_large_image" },
    title: { default: title, template: `%s | ${brand.name}` },
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const site = await getSite()
  const { brand, status, texts, selling, design } = site
  const look = { ...cssVariables(brand.colors), ...headingVariables(brand.headingFont), colorScheme: paletteOf(brand.colors).dark ? "dark" : "light" }
  return (
    <html lang="vi" style={look} className={`${fontClasses} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <SiteProvider state={{ status, announcement: liveAnnouncement(site), texts: usableOverrides(texts), selling, design }}>
          {children}
          <Toaster />
        </SiteProvider>
      </body>
    </html>
  )
}
