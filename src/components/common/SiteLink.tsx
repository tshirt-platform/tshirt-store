import type { ComponentProps } from "react"
import Link from "next/link"

/** A link whose address the shop wrote: within the site without loading it anew, elsewhere in a tab of its own */
export function SiteLink({ href, children, ...rest }: Omit<ComponentProps<"a">, "href"> & { href: string }) {
  if (/^https?:\/\//i.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>
  // A file, an address of this site's own server, a phone number
  if (!href.startsWith("/") && !href.startsWith("#")) return <a href={href} {...rest}>{children}</a>
  return <Link href={href} {...rest}>{children}</Link>
}
