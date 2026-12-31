"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, ShoppingBag, X } from "lucide-react"
import { motion } from "motion/react"
import { selectCount, useCartStore } from "@/lib/cart/cart.store"
import { cn } from "@/lib/utils"
import { linksFor, TEMPLATES_HREF } from "./links"

const LINKS = [
  { href: "/products", label: "Sản phẩm" },
  { href: TEMPLATES_HREF, label: "Mẫu" },
  { href: "/#cach-in", label: "Cách in" },
  { href: "/#gia", label: "Giá" },
  { href: "/orders", label: "Tra cứu đơn" },
]

function CartLink({ count }: { count: number }) {
  return (
    <Link href="/cart" className="relative grid size-11 place-items-center hover:bg-sun" aria-label={`Giỏ hàng (${count})`}>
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

/** `templates`: false for a shop that has none, and the link to them is left out */
export function Header({ templates = true }: { templates?: boolean }) {
  const links = linksFor(LINKS, templates)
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
        <Link href="/" className="display mr-auto text-[1.65rem] whitespace-nowrap sm:text-3xl">TShirt Studio</Link>
        <nav aria-label="Chính" className="hidden lg:flex">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className={cn("flex h-11 items-center px-4 font-semibold hover:bg-sun", path?.startsWith(href) && "underline decoration-[3px] underline-offset-6")}
            >
              {label}
            </Link>
          ))}
        </nav>
        {/* On a phone the way to the products does not wait inside the menu */}
        <Link href="/products" aria-current={path === "/products" ? "page" : undefined} className="flex h-11 items-center px-2 text-[15px] font-semibold whitespace-nowrap hover:bg-sun lg:hidden">Sản phẩm</Link>
        <CartLink count={count} />
        <Link href="/products" className="hidden h-full items-center bg-ink px-7 font-semibold text-white hover:bg-black lg:ml-3 lg:flex">Bắt đầu thiết kế</Link>
        <button type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? "Đóng menu" : "Mở menu"} onClick={() => setOpenAt(open ? null : path)} className="grid size-11 place-items-center lg:hidden">
          {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id="menu" aria-label="Chính" className="absolute inset-x-0 top-full border-y-[2.5px] border-ink bg-background lg:hidden">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} onClick={() => setOpenAt(null)} className="display block border-b-[2.5px] border-ink px-4 py-4 text-4xl last:border-b-0 hover:bg-sun">
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}
