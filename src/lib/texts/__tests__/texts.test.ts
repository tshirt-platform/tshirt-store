import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it } from "vitest"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { lazyTexts, t } from "@/lib/texts"
import { catalogTexts, DEFAULTS } from "@/lib/texts/catalog"
import { placeholdersIn } from "@/lib/texts/define"
import { setOverrides, usableOverrides } from "@/lib/texts/overrides"
import { rich } from "@/lib/texts/rich"

const shopSays = (texts: Record<string, unknown>) => setOverrides(usableOverrides(texts))
afterEach(() => setOverrides({}))

const SRC = path.resolve(__dirname, "../../..")
const files = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((f) => /\.tsx?$/.test(f) && !f.includes("__tests__"))
  .map((name) => ({ name: name.replaceAll("\\", "/"), code: readFileSync(path.join(SRC, name), "utf8") }))

describe("t", () => {
  it("gives our own text, or the shop's as soon as there is one", () => {
    expect(t("header.start")).toBe("Bắt đầu thiết kế")
    shopSays({ "header.start": "Làm áo" })
    expect(t("header.start")).toBe("Làm áo")
    setOverrides({})
    expect(t("header.start")).toBe("Bắt đầu thiết kế")
  })

  it("fills placeholders, numbers the Vietnamese way", () => {
    expect(t("home.products.allCount", { count: 1200 })).toBe("Xem cả 1.200 sản phẩm")
    shopSays({ "product.time.range": "Chậm nhất {max} ngày, nhanh nhất {min} ngày, {max} ngày là nhiều" })
    expect(t("product.time.range", { min: 3, max: 5 })).toBe("Chậm nhất 5 ngày, nhanh nhất 3 ngày, 5 ngày là nhiều")
  })

  it("does not read a value as a text of its own", () => {
    expect(t("home.process.step", { number: 1, name: "{number} $& {name}" })).toBe("Bước 1: {number} $& {name}")
  })

  it("asks for exactly the placeholders of the text", () => {
    // @ts-expect-error a value is missing
    expect(t("home.products.allCount")).toBe("Xem cả {count} sản phẩm")
    // @ts-expect-error there is no such key
    void (() => t("no.such.text"))
  })
})

describe("the shop's own texts", () => {
  it("leaves out what could not be shown", () => {
    expect(usableOverrides({ "no.such": "x", "header.start": "  ", "header.cart": "Giỏ {cuont}", "header.products": 5, "error.title": "Hỏng rồi", constructor: "x" })).toEqual({ "error.title": "Hỏng rồi" })
  })

  it("reaches tables made when a module loaded", () => {
    const table = lazyTexts({ cart: "meta.cart", pay: "meta.payment" })
    shopSays({ "meta.cart": "Túi đồ" })
    expect({ ...table }).toEqual({ cart: "Túi đồ", pay: "Chuyển khoản" })
    expect(Object.hasOwn(table, "cart")).toBe(true)
  })
})

describe("rich", () => {
  const draw = () => renderToStaticMarkup(createElement("p", null, rich("home.products.allCount", { count: createElement("b", null, 4) })))
  it("puts elements where the text has them, and never as HTML", () => {
    shopSays({ "home.products.allCount": "<i>{count}</i> món" })
    expect(draw()).toBe("<p>&lt;i&gt;<b>4</b>&lt;/i&gt; món</p>")
  })
  it("does not lose a link because the shop's text forgot it", () => {
    shopSays({ "home.products.allCount": "Xem hết" })
    expect(draw()).toBe("<p>Xem cả <b>4</b> sản phẩm</p>")
  })
})

describe("the catalog", () => {
  const all = catalogTexts()
  it("has each key once, with a text and a place", () => {
    expect(new Set(all.map((e) => e.key)).size).toBe(all.length)
    for (const { key, text, place } of all) {
      expect(key).toMatch(/^[a-z]\w*(\.\w+)+$/i)
      expect(text.trim(), key).toBe(text)
      expect(text && place, key).toBeTruthy()
      expect(text.replace(/\{\w+\}/g, ""), key).not.toMatch(/[{}]/)
    }
  })
  it("has no text that is used nowhere", () => {
    const code = files.filter((f) => !f.name.startsWith("lib/texts/")).map((f) => f.code).join("\n")
    expect(Object.keys(DEFAULTS).filter((key) => !code.includes(`"${key}"`))).toEqual([])
  })
  it("tells the placeholders apart", () => {
    expect(placeholdersIn("{a} {b} {a} { c } {}")).toEqual(["a", "b"])
  })
})

describe("server code", () => {
  it("waits for the shop's words before it uses any", () => {
    // The layout is not drawn again when only the next page is asked for, so each of them has to ask
    const drawn = files.filter((f) => /^app\/.*(page|layout|not-found)\.tsx$/.test(f.name) && !/^["']use client/.test(f.code))
    expect(drawn.length).toBeGreaterThan(8)
    expect(drawn.filter((f) => !f.code.includes("getSite()")).map((f) => f.name)).toEqual([])
    const routes = files.filter((f) => /^app\/.*route\.tsx?$/.test(f.name) && /@\/lib\/texts"/.test(f.code))
    expect(routes.filter((f) => !/(getSite|loadSite)\(\)/.test(f.code)).map((f) => f.name)).toEqual([])
  })
})
