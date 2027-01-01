import Link from "next/link"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { hrefOf, type ShopQuery } from "@/lib/product/shop-query"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

/** The first, the last and those around this one; null where two or more are left out */
export function pageNumbers(page: number, pages: number): (number | null)[] {
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
  return near.flatMap((n, i) => {
    const left = i > 0 ? n - near[i - 1] - 1 : 0
    // A gap of one takes as much room as the number itself
    return left === 0 ? [n] : [left === 1 ? n - 1 : null, n]
  })
}

const STEP = "inked grid h-12 min-w-12 place-items-center bg-white px-2 font-semibold hover:bg-sun"

export function Pages({ query, page, pages }: { query: ShopQuery; page: number; pages: number }) {
  if (pages < 2) return null
  const to = (n: number) => hrefOf({ ...query, page: n })
  return (
    <nav aria-label={t("shop.pages")} className="mt-10 flex flex-wrap items-center justify-center gap-2 tabular-nums">
      {page > 1 && <Link href={to(page - 1)} rel="prev" aria-label={t("shop.pages.previous")} className={STEP}><ArrowLeft className="size-5" aria-hidden /></Link>}
      {pageNumbers(page, pages).map((n, i) =>
        n === null ? (
          <span key={`gap-${i}`} aria-hidden className="px-1">…</span>
        ) : (
          <Link key={n} href={to(n)} aria-label={t("shop.pages.page", { number: n })} aria-current={n === page ? "page" : undefined} className={cn(STEP, n === page && "bg-ink text-white hover:bg-ink")}>
            {n}
          </Link>
        )
      )}
      {page < pages && <Link href={to(page + 1)} rel="next" aria-label={t("shop.pages.next")} className={STEP}><ArrowRight className="size-5" aria-hidden /></Link>}
    </nav>
  )
}
