import { afterEach, describe, expect, it } from "vitest"
import { DEFAULT_SELLING, setSelling } from "@/lib/site/selling"
import { blocksOf, isGroup, paidAheadFrom, wearerText, withDesign } from "../groups"
import type { CartLine } from "../line-item"

const line = (id: string, no: number | null, more: Partial<CartLine> = {}): CartLine => ({
  id, title: "Áo thun", quantity: 1, unit_price: 100, variant_id: `v-${id}`,
  metadata: {
    designs: [{ side: "front", png_url: "old", json_url: "old" }], garment: { size: id },
    ...(no === null ? {} : { group: { id: "g1", kind: "sizes", no } }),
  },
  ...more,
})

afterEach(() => setSelling(DEFAULT_SELLING))

describe("the cart in blocks", () => {
  it("keeps a group where its first line was, in the order of its places", () => {
    const blocks = blocksOf([line("a", null), line("L", 2), line("b", null), line("S", 1)])
    expect(blocks.map((b) => (isGroup(b) ? b.lines.map((l) => l.id).join("+") : b.id))).toEqual(["a", "S+L", "b"])
  })
})

describe("another design on a group of sizes", () => {
  it("goes on every line, each with its own size, place and number", () => {
    const items = withDesign([line("a", null), line("S", 1, { quantity: 3 }), line("L", 2)], "g1", { designs: ["new"], garment: { size: "S" } })
    expect(items).toEqual([
      { variant_id: "v-S", quantity: 3, metadata: { designs: ["new"], garment: { size: "S" }, group: { id: "g1", kind: "sizes", no: 1 } } },
      { variant_id: "v-L", quantity: 1, metadata: { designs: ["new"], garment: { size: "L" }, group: { id: "g1", kind: "sizes", no: 2 } } },
    ])
  })
})

describe("paying ahead", () => {
  it("is asked of a group from the shop's number on, not of many single lines", () => {
    expect(paidAheadFrom([line("S", 1, { quantity: 4 })])).toBeNull()
    expect(paidAheadFrom([line("S", 1, { quantity: 4 }), line("L", 2)])).toBe(5)
    expect(paidAheadFrom([line("a", null, { quantity: 9 })])).toBeNull()
    setSelling({ ...DEFAULT_SELLING, groupDepositFrom: 0 })
    expect(paidAheadFrom([line("S", 1, { quantity: 40 })])).toBeNull()
  })
})

describe("whose piece it is", () => {
  it("says a name once, and the number after it", () => {
    expect(wearerText({ member: "Mẹ", print_name: null, print_number: null })).toBe("Mẹ")
    expect(wearerText({ member: "THẢO", print_name: "THẢO", print_number: "07" })).toBe("THẢO · số 07")
    expect(wearerText({ member: null, print_name: null, print_number: null })).toBe("")
  })
})
