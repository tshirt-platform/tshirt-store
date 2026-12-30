import Link from "next/link"

const TYPES = [
  { label: "Tất cả", value: "" },
  { label: "Áo thun", value: "tshirt" },
  { label: "Áo polo", value: "polo" },
  { label: "Hoodie", value: "hoodie" },
]

export function ProductFilter({ active }: { active: string }) {
  return (
    <nav aria-label="Loại áo" className="inked flex w-full lg:w-fit overflow-x-auto bg-white">
      {TYPES.map(({ label, value }) => (
        <Link
          key={value}
          href={value ? `/products?type=${value}` : "/products"}
          aria-current={active === value ? "page" : undefined}
          className="flex h-12 items-center px-2 text-[15px] font-semibold max-lg:flex-1 max-lg:justify-center whitespace-nowrap transition-colors hover:bg-sun aria-[current=page]:bg-ink aria-[current=page]:text-white lg:px-6 lg:text-base"
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
