import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { Footer } from "@/components/landing/Footer"
import { Header } from "@/components/landing/Header"

vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_MEDUSA_URL: "http://api.test", NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_test" } }))
vi.mock("@/lib/medusa", () => ({ medusa: {} }))
vi.mock("next/navigation", () => ({ usePathname: () => "/" }))

describe("the links to the templates", () => {
  it.each([["Header", Header], ["Footer", Footer]])("%s shows them unless the shop has none", (_name, Menu) => {
    expect(renderToStaticMarkup(<Menu />)).toContain("/#mau")
    const without = renderToStaticMarkup(<Menu templates={false} />)
    expect(without).not.toContain("/#mau")
    expect(without).toContain("/products")
  })
})
