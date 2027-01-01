import Link from "next/link"
import { headingSize } from "@/lib/site/fit-text"
import type { ClosingSection } from "@/lib/site/types"
import { cn } from "@/lib/utils"

export function Closing({ section: { title, button }, anchor }: { section: ClosingSection; anchor: string }) {
  const size = title.length <= 14 ? "text-7xl lg:text-[13rem]" : headingSize(title, ["text-6xl lg:text-[10rem]", "text-5xl lg:text-[8rem]", "text-4xl lg:text-7xl"])
  return (
    <section id={anchor} className="bg-ink px-4 py-24 text-white lg:px-8 lg:py-40">
      <h2 className={cn("display wrap-anywhere", size)}>{title}</h2>
      <Link
        href="/products"
        className="mt-10 inline-block min-h-16 max-w-full bg-sun px-8 py-4 text-xl leading-8 font-semibold shadow-[7px_7px_0_var(--pink)] transition-[translate,box-shadow] duration-100 wrap-anywhere active:translate-[4px] active:shadow-[3px_3px_0_var(--pink)]"
      >
        {button}
      </Link>
    </section>
  )
}
