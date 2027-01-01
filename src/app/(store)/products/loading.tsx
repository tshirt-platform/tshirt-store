import { t } from "@/lib/texts"

export default function ProductsLoading() {
  return (
    <div role="status" aria-label={t("shop.loading")}>
      <div className="border-b-[2.5px] border-ink bg-sun px-4 pt-5 pb-7 lg:px-8 lg:pt-8 lg:pb-9">
        <p className="display text-7xl lg:text-[8.5rem]">{t("shop.title")}</p>
      </div>
      <div className="h-24 border-b-[2.5px] border-ink bg-white lg:h-34" />
      <div className="grid grid-cols-2 gap-3 px-4 pt-20 pb-14 sm:gap-5 md:grid-cols-3 lg:px-8">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="inked bg-white">
            <div className="aspect-square animate-pulse bg-stage" />
            <div className="h-36" />
          </div>
        ))}
      </div>
    </div>
  )
}
