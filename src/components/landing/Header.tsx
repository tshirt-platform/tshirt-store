"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, ShoppingBag, X } from "lucide-react"
import { motion } from "motion/react"
import { selectCount, useCartStore } from "@/lib/cart/cart.store"
import { SiteLink } from "@/components/common/SiteLink"
import type { MenuItem } from "@/lib/site/types"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { BrandMark, type Mark } from "./BrandMark"

/** More letters than this beside the name and the buttons would not fit in one line of a small laptop */
const FITS_IN_LINE = 62
const lettersIn = (links: MenuItem[]) => links.reduce((n, l) => n + l.label.length + 4, 0)

function CartLink({ count }: { count: number }) {
  return (
    <Link href="/cart" className="relative grid size-11 place-items-center hover:bg-sun" aria-label={t("header.cart", { count })}>
      <ShoppingBag className="size-6" aria-hidden />
      {count > 0 && (
        // Keyed by the count, so it remounts and pops each time the number changes
        <motion.span
          key={count}
          initial={{ scale: 1.7 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 15 }}
          className="absolute right-0 top-0 min-w-5 rounded-full bg-ink px-1 text-center text-xs leading-5 font-semibold text-white"
        >
          {count > 99 ? "99+" : count}
        </motion.span>
      )}
    </Link>
  )
}

/** `links`: only those that lead somewhere, see `liveLinks` */
export function Header({ mark, links }: { mark: Mark; links: MenuItem[] }) {
  // A long menu stays behind its button on any screen
  const inLine = lettersIn(links) + mark.name.length <= FITS_IN_LINE + 18
  // Remembers where it was opened, so going to another page closes it
  const [openAt, setOpenAt] = useState<string | null>(null)
  const path = usePathname()
  const open = openAt === path
  const count = useCartStore(selectCount)

  useEffect(() => {
    void useCartStore.getState().restore()
  }, [])

  return (
    <header className="sticky top-0 z-40 border-b-[2.5px] border-ink bg-background" onKeyDown={(e) => e.key === "Escape" && setOpenAt(null)}>
      <div className="flex h-[calc(4rem-2.5px)] items-center gap-1 pl-4 pr-2 lg:pl-8 lg:pr-0">
        <BrandMark mark={mark} className="mr-auto" />
        <nav aria-label={t("header.nav")} className={cn("hidden whitespace-nowrap", inLine && "lg:flex")}>
          {links.map(({ href, label }, i) => (
            <SiteLink
              key={`${href} ${i}`}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className={cn("flex h-11 items-center px-4 font-semibold hover:bg-sun", href !== "/" && path?.startsWith(href) && "underline decoration-[3px] underline-offset-6")}
            >
              {label}
            </SiteLink>
          ))}
        </nav>
        {/* On a phone the way to the products does not wait inside the menu */}
        <Link href="/products" aria-current={path === "/products" ? "page" : undefined} className="flex h-11 items-center px-2 text-[15px] font-semibold whitespace-nowrap hover:bg-sun lg:hidden">{t("header.products")}</Link>
        <CartLink count={count} />
        <Link href="/products" className="hidden h-full items-center bg-ink px-7 font-semibold whitespace-nowrap text-white hover:bg-black lg:ml-3 lg:flex">{t("header.start")}</Link>
        <button type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? t("header.closeMenu") : t("header.openMenu")} onClick={() => setOpenAt(open ? null : path)} className={cn("grid size-11 shrink-0 place-items-center lg:mx-2", inLine && "lg:hidden")}>
          {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id="menu" aria-label={t("header.nav")} className={cn("absolute inset-x-0 top-full max-h-[calc(100svh-4rem)] overflow-y-auto border-y-[2.5px] border-ink bg-background", inLine && "lg:hidden")}>
          {links.map(({ href, label }, i) => (
            <SiteLink key={`${href} ${i}`} href={href} onClick={() => setOpenAt(null)} className="display block border-b-[2.5px] border-ink px-4 py-4 text-4xl wrap-anywhere last:border-b-0 hover:bg-sun">
              {label}
            </SiteLink>
          ))}
        </nav>
      )}
    </header>
  )
}
