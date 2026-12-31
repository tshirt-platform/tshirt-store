import { afterEach, describe, expect, it, vi } from "vitest"

const list = vi.hoisted(() => vi.fn())
vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_STORE_URL: "https://shop.example" } }))
vi.mock("@/lib/medusa", () => ({ medusa: { store: { product: { list } } } }))

import { sharePicturePath } from "@/lib/seo"
import robots from "../robots"
import sitemap from "../sitemap"

afterEach(() => void vi.useRealTimers())

describe("robots.txt", () => {
  it("lets the picture of a shared link be fetched", () => {
    const closed = [robots().rules].flat().flatMap((r) => r.disallow ?? [])
    expect(closed.filter((path) => sharePicturePath("prod_1", "Đen").startsWith(path))).toEqual([])
  })
})

describe("the sitemap", () => {
  it("fails rather than forget the products, and later keeps the last good list", async () => {
    vi.useFakeTimers()
    list.mockRejectedValueOnce(new Error("away"))
    await expect(sitemap()).rejects.toThrow("away")
    list.mockResolvedValueOnce({ products: [{ id: "prod_1" }], count: 1 })
    expect((await sitemap()).map((p) => p.url)).toContain("https://shop.example/products/prod_1")
    vi.advanceTimersByTime(3_700_000)
    list.mockRejectedValueOnce(new Error("away"))
    expect(await sitemap()).toHaveLength(3)
  })
})
