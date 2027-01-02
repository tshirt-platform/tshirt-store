import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_SITE } from "../defaults"
import { liveAnnouncement } from "../links"
import { readSite } from "../schema"

vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_MEDUSA_URL: "http://backend.internal:9000", NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_test" } }))
const fetchMock = vi.fn()
beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
  vi.spyOn(console, "error").mockImplementation(() => undefined)
  // What is kept for the whole process outlives the modules
  const all = globalThis as unknown as Record<symbol, unknown>
  for (const name of ["site", "texts", "design"]) delete all[Symbol.for(`tshirt-store.${name}`)]
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const shop = (name: string, more: object = {}) => ({ site: { brand: { name }, ...more } })
const load = async () => ({ ...(await import("../load")), t: (await import("@/lib/texts")).t })

describe("readSite", () => {
  it("replaces only what cannot be used", () => {
    const site = readSite({
      site: {
        brand: { name: "Áo Nhà Làm", logo_url: "/store/site-files/logo-1.png", favicon_url: "https://evil.example/x.png", colors: { ink: "#112233", accent: "red;}body{display:none", sun: "#ABCDEF" }, heading_font: 5 },
        status: { open: false, notice: "Nghỉ Tết" },
        contact: { phone: "0901", email: null },
        menus: { header: [{ label: "Xấu", href: "javascript:alert(1)" }, { label: "Tốt", href: "/products" }, { label: "", href: "/x" }], footer: "none" },
        delivery: { min_days: 5, max_days: 3 },
        pages: [{ slug: "doi-tra", title: "Đổi trả" }, { slug: "../admin", title: "x" }],
      },
    })
    expect(site.brand).toMatchObject({ name: "Áo Nhà Làm", tagline: "", logo: "/api/site-files/logo-1.png", favicon: null, headingFont: "big-shoulders" })
    expect(site.brand.colors).toEqual({ ...DEFAULT_SITE.brand.colors, ink: "#112233", sun: "#abcdef" })
    expect(site.status).toEqual({ open: false, notice: "Nghỉ Tết" })
    expect(site.contact).toMatchObject({ phone: "0901", email: "" })
    expect(site.menus).toEqual({ header: [{ label: "Tốt", href: "/products" }], footer: DEFAULT_SITE.menus.footer })
    expect(site.delivery).toEqual({ min: 3, max: 5 })
    expect(site.pages).toEqual([{ slug: "doi-tra", title: "Đổi trả", inFooter: false }])
    expect(site.sections).toBe(DEFAULT_SITE.sections)
  })

  it("keeps the order of the sections, and the built-in ones once", () => {
    const sections = [
      { id: "closing", type: "closing", visible: true, title: "Hết", button: "Đi" },
      { id: "a", type: "custom", visible: true, title: "", body: "x", image_url: null, button_label: "Bấm", button_href: "data:text/html,x" },
      { id: "closing", type: "closing", visible: true, title: "Nữa", button: "Đi" },
      { id: "process", type: "process", title: "Ba bước", note: "", steps: [{ title: "a", text: "" }] },
      { id: "x", type: "carousel" },
      { id: "prices", type: "prices", visible: false, title: "Giá", note: "" },
    ]
    const read = readSite(shop("A", { home: { sections } })).sections
    expect(read.map((s) => `${s.type} ${s.visible}`)).toEqual(["closing true", "custom true", "prices false"])
    expect(read[1]).toMatchObject({ button: null, image: null })
  })

  it("shows an announcement without a link that cannot be used or leads nowhere", () => {
    const bar = (link_href: unknown, more: object = {}) =>
      liveAnnouncement(readSite(shop("A", { announcement: { text: "Giảm 10%", link_label: "Xem", link_href }, ...more })))
    const plain = { text: "Giảm 10%", link: null }
    expect(bar("/products")).toEqual({ text: "Giảm 10%", link: { label: "Xem", href: "/products" } })
    expect(bar("javascript:alert(1)")).toEqual(plain)
    expect(bar("/trang/tet")).toEqual(plain)
    expect(bar("/trang/tet", { pages: [{ slug: "tet", title: "Tết" }] })?.link?.href).toBe("/trang/tet")
    expect(bar("")).toEqual(plain)
    expect(readSite(shop("A", { announcement: null })).announcement).toBeNull()
    expect(readSite(shop("A", { announcement: { text: " " } })).announcement).toBeNull()
    expect(readSite(shop("A")).announcement).toBeNull()
  })

  it("does not take an answer without a site for an empty one", () => {
    expect(() => readSite({ message: "Not found" })).toThrow()
  })
})

describe("loadSite", () => {
  it("asks once for everyone who wants it at the same time, and again after half a minute", async () => {
    const { loadSite, t } = await load()
    fetchMock.mockImplementation(async () => Response.json(shop("A", { texts: { "header.start": "Vào việc" } })))
    const all = await Promise.all([loadSite(), loadSite(), loadSite()])
    expect(all.map((s) => s.brand.name)).toEqual(["A", "A", "A"])
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe("http://backend.internal:9000/store/site")
    expect(t("header.start")).toBe("Vào việc")
    vi.advanceTimersByTime(30_001)
    fetchMock.mockImplementation(async () => Response.json(shop("B")))
    expect((await loadSite()).brand.name).toBe("B")
    expect(t("header.start")).toBe("Bắt đầu thiết kế")
  })

  it("keeps the last answer while the backend is away, then is a shop without a name", async () => {
    const { loadSite, t } = await load()
    fetchMock.mockResolvedValueOnce(Response.json(shop("A", { texts: { "header.start": "Vào việc" } }))).mockRejectedValue(new TypeError("fetch failed"))
    await loadSite()
    vi.advanceTimersByTime(5 * 60_000)
    expect((await loadSite()).brand.name).toBe("A")
    expect(t("header.start")).toBe("Vào việc")
    vi.advanceTimersByTime(6 * 60_000)
    expect(await loadSite()).toEqual(DEFAULT_SITE)
    expect(t("header.start")).toBe("Bắt đầu thiết kế")
  })

  it("does not ask a backend that is away for every page", async () => {
    const { loadSite } = await load()
    fetchMock.mockRejectedValue(new TypeError("fetch failed"))
    await loadSite()
    await loadSite()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(5_001)
    fetchMock.mockImplementation(async () => Response.json(shop("A")))
    expect((await loadSite()).brand.name).toBe("A")
  })
})

describe("loadPage", () => {
  const page = { page: { slug: "doi-tra", title: "Đổi trả", body: "x", seo_title: null, updated_at: "2027-01-01" } }
  it("tells a page that was taken down from a backend that is away", async () => {
    const { loadPage } = await load()
    fetchMock.mockImplementationOnce(async () => Response.json(page)).mockRejectedValueOnce(new TypeError("fetch failed"))
    expect(await loadPage("doi-tra")).toMatchObject({ title: "Đổi trả", seoTitle: "" })
    vi.advanceTimersByTime(60_000)
    expect(await loadPage("doi-tra")).toMatchObject({ title: "Đổi trả" })
    fetchMock.mockImplementationOnce(async () => new Response("", { status: 404 }))
    expect(await loadPage("doi-tra")).toBeNull()
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"))
    await expect(loadPage("khac")).rejects.toThrow("fetch failed")
  })
})

describe("GET /shop-icon", () => {
  const ask = async () => (await import("@/app/shop-icon/route")).GET()
  it("leads to the icon the shop uploaded, or draws one in its colours", async () => {
    fetchMock.mockImplementationOnce(async () => Response.json({ site: { brand: { name: "A", favicon_url: "/api/site-files/a-1.png" } } }))
    const sent = await ask()
    expect([sent.status, sent.headers.get("location")]).toEqual([307, "/api/site-files/a-1.png"])
    vi.advanceTimersByTime(30_001)
    fetchMock.mockImplementationOnce(async () => Response.json(shop("A")))
    expect(await (await ask()).text()).toContain('fill="#ff5fa8"')
  })
})

describe("a page that is not there", () => {
  it("has a title of its own, which Next takes from the not-found file", async () => {
    fetchMock.mockImplementation(async () => Response.json(shop("A")))
    vi.doMock("server-only", () => ({}))
    vi.doMock("../site", async () => ({ getSite: (await import("../load")).loadSite }))
    vi.doMock("@/lib/site/site", async () => ({ getSite: (await import("../load")).loadSite }))
    const { generateMetadata } = await import("@/app/(store)/not-found")
    expect((await generateMetadata()).title).toBe("Trang không tồn tại")
  })
})

describe("GET /api/site-files/:name", () => {
  const ask = async (name: string) => (await import("@/app/api/site-files/[name]/route")).GET(new Request("http://localhost/x"), { params: Promise.resolve({ name }) })
  it("passes on pictures, which cannot run anything, and nothing else", async () => {
    fetchMock.mockImplementationOnce(async () => new Response("<svg/>", { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=31536000, immutable" } }))
    const res = await ask("abc.svg")
    expect(fetchMock.mock.calls[0][0]).toBe("http://backend.internal:9000/store/site-files/abc.svg")
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({ "x-publishable-api-key": "pk_test" })
    expect(res.headers.get("content-security-policy")).toContain("sandbox")
    expect(res.headers.get("cache-control")).toContain("immutable")
    fetchMock.mockImplementationOnce(async () => new Response("<script>", { headers: { "content-type": "text/html" } }))
    expect((await ask("abc.png")).status).toBe(502)
    fetchMock.mockClear()
    expect((await ask("../site")).status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
