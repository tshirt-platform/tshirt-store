import Link from "next/link"
import type { ShirtType } from "@tshirt-platform/shared"
import { TYPE_LABEL } from "@/lib/print/garment-words"

/** The kinds of products there are. Nothing to choose from when there is only one */
export function ProductFilter({ types, active }: { types: ShirtType[]; active: string }) {
  if (types.length < 2) return null
  const choices = [{ label: "Tất cả", value: "" }, ...types.map((value) => ({ label: TYPE_LABEL[value], value }))]
  return (
    <nav aria-label="Loại sản phẩm" className="inked flex w-full lg:w-fit overflow-x-auto bg-white">
      {choices.map(({ label, value }) => (
        <Link
          key={value}
          href={value ? `/products?type=${value}` : "/products"}
          aria-current={active === value ? "page" : undefined}
          className="flex h-12 shrink-0 items-center px-3 text-[15px] font-semibold max-lg:flex-1 max-lg:justify-center whitespace-nowrap transition-colors hover:bg-sun aria-[current=page]:bg-ink aria-[current=page]:text-white lg:px-6 lg:text-base"
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
