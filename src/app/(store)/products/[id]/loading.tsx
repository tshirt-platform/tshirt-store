import { t } from "@/lib/texts"

/** Shaped like the page that is coming, so nothing jumps when it does */
export default function ProductLoading() {
  return (
    <div role="status" aria-label={t("shop.loading")}>
      <div className="h-[46.5px] border-b-[2.5px] border-ink bg-white" />
      <div className="border-ink lg:grid lg:min-h-[calc(100svh-8rem)] lg:grid-cols-[1.35fr_1fr] lg:border-b-[2.5px]">
        <div className="border-ink bg-stage motion-safe:animate-pulse max-lg:aspect-square max-lg:border-b-[2.5px] lg:border-r-[2.5px]" />
        <p className="display px-4 pt-6 text-6xl lg:px-12 lg:pt-8 lg:text-7xl">{t("buy.loading")}</p>
      </div>
    </div>
  )
}
