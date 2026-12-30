import Link from "next/link"

export function Closing() {
  return (
    <section className="bg-ink px-4 py-24 text-white lg:px-8 lg:py-40">
      <h2 className="display text-7xl lg:text-[13rem]">Tới lượt bạn</h2>
      <Link
        href="/products"
        className="mt-10 inline-block h-16 bg-sun px-8 text-xl leading-16 font-semibold text-ink shadow-[7px_7px_0_var(--pink)] transition-[translate,box-shadow] duration-100 active:translate-[4px] active:shadow-[3px_3px_0_var(--pink)]"
      >
        Chọn áo để thiết kế
      </Link>
    </section>
  )
}
