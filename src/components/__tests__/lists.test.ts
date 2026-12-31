import { describe, expect, it, vi } from "vitest"
import { priceRows } from "@/components/home/PriceList"
import { pageNumbers } from "@/components/shop/Pages"
import { toCatalogItem } from "@/lib/product/catalog"

vi.mock("@/lib/medusa", () => ({ medusa: {} }))

describe("pageNumbers", () => {
  it("leaves out only what takes more room than it saves", () => {
    expect(pageNumbers(1, 4)).toEqual([1, 2, 3, 4])
    expect(pageNumbers(1, 9)).toEqual([1, 2, null, 9])
    expect(pageNumbers(5, 9)).toEqual([1, null, 4, 5, 6, null, 9])
    expect(pageNumbers(9, 9)).toEqual([1, null, 8, 9])
  })
})

describe("priceRows", () => {
  const item = (id: string, handle: string, amount: number) =>
    toCatalogItem({ id, title: id, handle, variants: [{ calculated_price: { calculated_amount: amount } }] }) ?? []
  it("names each product of a small shop and each kind of a large one", () => {
    const few = [item("a", "tshirt-basic", 100), item("b", "polo", 300)].flat()
    expect(priceRows(few).map((r) => r.href)).toEqual(["/products/a", "/products/b"])
    const many = Array.from({ length: 9 }, (_, i) => item(`p${i}`, i < 8 ? "tshirt-basic" : "polo", 100 + i)).flat()
    expect(priceRows(many)).toEqual([
      { href: "/products?type=tshirt", name: "Áo thun", price: 100, from: true },
      { href: "/products?type=polo", name: "Áo polo", price: 108, from: false },
    ])
  })
})
