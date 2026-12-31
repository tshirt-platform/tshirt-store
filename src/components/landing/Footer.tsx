import Link from "next/link"
import { linksFor, TEMPLATES_HREF } from "./links"

const LINKS = [
  { href: "/products", label: "Sản phẩm" },
  { href: TEMPLATES_HREF, label: "Mẫu có sẵn" },
  { href: "/#gia", label: "Giá dự kiến" },
  { href: "/#faq", label: "Hỏi đáp" },
  { href: "/orders", label: "Tra cứu đơn" },
]

/** `templates`: false for a shop that has none, and the link to them is left out */
export function Footer({ templates = true }: { templates?: boolean }) {
  return (
    <footer className="border-t-[2.5px] border-ink bg-white px-4 py-8 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Link href="/" className="display text-3xl">TShirt Studio</Link>
        <ul className="-mx-3 flex flex-wrap">
          {linksFor(LINKS, templates).map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className="inline-flex h-11 items-center px-3 font-semibold underline-offset-4 hover:underline">{label}</Link>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4 text-sm text-ink-2">Đang chuẩn bị mở bán. Giá và quy trình in trên trang là dự kiến.</p>
    </footer>
  )
}
