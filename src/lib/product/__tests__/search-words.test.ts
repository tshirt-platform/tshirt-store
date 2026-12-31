import { describe, expect, it } from "vitest"
import { sizesText } from "../card-words"
import { searchFor, wordsOf } from "../search-words"
import { readQuery } from "../shop-query"
import { bySize } from "../sizes"

const finds = (typed: string, text: string) => searchFor(typed)(wordsOf(text))
const tee = "Áo thun cổ tròn Đỏ Đen S M"

describe("searching", () => {
  it("understands colours and sizes the way people ask for them", () => {
    for (const typed of ["màu đen", "áo màu đỏ", "size M", "cỡ s", "áo thun size m màu đen", "AO DO", "thu", "cổ tr"]) expect(finds(typed, tee), typed).toBe(true)
  })

  it("does not take one word for another", () => {
    expect(finds("đen", "Giao đến nhà")).toBe(false)
    expect(finds("đỏ", "Đổi trả trong 7 ngày")).toBe(false)
    expect(finds("un", tee)).toBe(false)
    expect(finds("size M", "Áo mềm Đỏ S")).toBe(false)
    expect(finds("size XL", "Áo thun XXL")).toBe(false)
  })

  it("finds words written with separate accents", () => {
    expect(finds("đỏ".normalize("NFD"), tee)).toBe(true)
  })
})

describe("sizes", () => {
  it("go from small to large", () => {
    expect(["XXL", "S", "10", "XS", "2", "M"].sort(bySize)).toEqual(["XS", "S", "M", "XXL", "2", "10"])
    expect(sizesText(["XS", "S", "M"])).toBe("XS đến M")
    expect(sizesText(["Lớn", "Nhỏ", "Vừa"])).toBe("3 size")
  })
})

describe("an address with thousands of choices", () => {
  it("is cut to what a person could pick", () => {
    const color = Array.from({ length: 5000 }, (_, i) => `c${i}`)
    expect(readQuery({ color, size: ["M", "M", " M "] })).toMatchObject({ colors: color.slice(0, 20), sizes: ["M"] })
  })
})
