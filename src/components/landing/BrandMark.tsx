import Link from "next/link"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

/** What of the brand the header and the footer show */
export interface Mark {
  name: string
  logo: string | null
}

/** A long name is set smaller rather than cut off */
const nameSize = (name: string) => (name.length > 26 ? "text-base sm:text-lg" : name.length > 15 ? "text-lg sm:text-2xl" : "text-[1.65rem] sm:text-3xl")

/** The shop's logo, or its name when it has none, as the way home */
export function BrandMark({ mark: { name, logo }, className }: { mark: Mark; className?: string }) {
  return (
    <Link href="/" aria-label={logo ? t("header.home", { name }) : undefined} className={cn("min-w-0", className)}>
      {logo ? (
        // Any shape of logo; its size is not known beforehand. "low" keeps React from preloading it for the editor, which has no header
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" fetchPriority="low" className="h-10 w-auto max-w-44 object-contain object-left lg:max-w-64" />
      ) : (
        <span className={cn("display line-clamp-2 wrap-anywhere", nameSize(name))}>{name}</span>
      )}
    </Link>
  )
}
