import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { Footer } from "@/components/landing/Footer"
import { Header } from "@/components/landing/Header"
import { DEFAULT_SITE } from "@/lib/site/defaults"
import { liveLinks } from "@/lib/site/links"
import type { Site } from "@/lib/site/types"

vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_MEDUSA_URL: "http://api.test", NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_test" } }))
vi.mock("@/lib/medusa", () => ({ medusa: {} }))
vi.mock("next/navigation", () => ({ usePathname: () => "/" }))

const header = (site: Site, templates = true) =>
  renderToStaticMarkup(<Header mark={site.brand} links={liveLinks(site.menus.header, site, templates)} />)
const footer = (site: Site, templates = true) => renderToStaticMarkup(<Footer site={site} templates={templates} />)

describe("the links to the templates", () => {
  it.each([["Header", header], ["Footer", footer]])("%s shows them unless the shop has none", (_name, draw) => {
    expect(draw(DEFAULT_SITE)).toContain("/#mau")
    const without = draw(DEFAULT_SITE, false)
    expect(without).not.toContain("/#mau")
    expect(without).toContain("/products")
  })
})

describe("the links to parts of the home page and to pages", () => {
  const site: Site = {
    ...DEFAULT_SITE,
    sections: [...DEFAULT_SITE.sections.map((s) => (s.type === "prices" ? { ...s, visible: false } : s)), { id: "xuong", type: "custom", visible: true, title: "Xưởng", body: "", image: null, button: null }],
    pages: [{ slug: "doi-tra", title: "Đổi trả", inFooter: true }, { slug: "rieng", title: "Riêng", inFooter: false }],
  }
  const links = ["/#gia", "/#faq", "/#xuong", "/#khong-co", "/trang/doi-tra", "/trang/da-go", "https://a.vn", "/orders"].map((href) => ({ href, label: href }))

  it("are left out when what they lead to is hidden or gone", () => {
    expect(liveLinks(links, site, true).map((l) => l.href)).toEqual(["/#faq", "/#xuong", "/trang/doi-tra", "https://a.vn", "/orders"])
  })
  it("the footer lists the pages meant for it, each once", () => {
    expect(footer(site)).toContain("/trang/doi-tra")
    expect(footer(site)).not.toContain("/trang/rieng")
    const twice = footer({ ...site, menus: { ...site.menus, footer: [{ href: "/trang/doi-tra", label: "Đổi trả hàng" }] } })
    expect(twice.match(/\/trang\/doi-tra/g)).toHaveLength(1)
  })
})

describe("the footer", () => {
  it("says how to reach the shop, and nothing where it left a field empty", () => {
    expect(footer(DEFAULT_SITE)).not.toMatch(/tel:|mailto:|Liên hệ|Mã số thuế/)
    const full = footer({ ...DEFAULT_SITE, contact: { ...DEFAULT_SITE.contact, phone: "0901 234.567", email: "a@b.vn", zalo: "+84 901 234 567", facebook: "javascript:alert(1)", instagram: "@ao.in", tax_code: "0312" } })
    expect(full).toContain('href="tel:0901234567"')
    expect(full).toContain('href="mailto:a@b.vn"')
    expect(full).toContain('href="https://zalo.me/0901234567"')
    expect(full).toContain('href="https://www.instagram.com/ao.in"')
    expect(full).toContain("Mã số thuế: 0312")
    expect(full).not.toContain("javascript")
  })
})
