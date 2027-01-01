import Link from "next/link"
import { Button } from "@/components/ui/button"
import { t } from "@/lib/texts"

export function NotFoundView() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <svg viewBox="0 0 120 100" className="text-ink size-32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" aria-hidden>
        <path d="M40 10 L20 22 L6 44 L24 54 L32 44 V90 H88 V44 L96 54 L114 44 L100 22 L80 10 C76 20 44 20 40 10 Z" />
        <text x="60" y="68" textAnchor="middle" fontSize="22" fontWeight="700" fill="currentColor" stroke="none">404</text>
      </svg>
      <h1 className="display text-6xl wrap-anywhere lg:text-8xl">{t("notFound.title")}</h1>
      <p className="text-muted-foreground text-sm">
        {t("notFound.advice")}
      </p>
      <Button asChild className="h-12 px-7 text-base">
        <Link href="/products">{t("notFound.products")}</Link>
      </Button>
      <Link href="/" className="grid min-h-11 place-items-center underline underline-offset-4">{t("notFound.home")}</Link>
    </div>
  )
}
