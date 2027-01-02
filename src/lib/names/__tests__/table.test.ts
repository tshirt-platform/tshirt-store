import { describe, expect, it } from "vitest"
import { guessColumns, readTable, rowsFrom, sizeNamed } from "../table"

const SIZES = ["S", "M", "L", "XL", "XXL"]
const read = (text: string, sizes = SIZES) => rowsFrom(guessColumns(readTable(text), sizes), sizes).map(({ name, number, size, unknownSize }) => [name, number, size, unknownSize])

describe("a pasted list", () => {
  it("is read by its headings, in any order", () => {
    expect(read("STT\tSize\tHọ và tên\tSố áo\n1\tM\tPhương Thảo\t07\n2\t2XL\tMinh\t10")).toEqual([["Phương Thảo", "07", "M", undefined], ["Minh", "10", "XXL", undefined]])
  })

  it("is read by what is in it when there are no headings, and the row count is no number", () => {
    expect(read("1\tThảo\t7\tM\n2\tMinh\t10\tL\n3\tAn\t11\tS")).toEqual([["Thảo", "7", "M", undefined], ["Minh", "10", "L", undefined], ["An", "11", "S", undefined]])
  })

  it("keeps quoted cells whole, whatever the delimiter", () => {
    expect(readTable('\uFEFFTên;Size\r\n"Lê; ""Tí""\nAn";M\r\n\r\n')).toEqual([["Tên", "Size"], ['Lê; "Tí"\nAn', "M"]])
    expect(readTable("a,b\nc")).toEqual([["a", "b"], ["c", ""]])
  })

  it("composes letters that came in two parts", () => {
    expect(readTable("Tha\u0309o")).toEqual([["Thảo"]])
  })

  it("says which size it does not know", () => {
    expect(read("Tên\tSize\nAn\t5XL")).toEqual([["An", "", null, "5XL"]])
  })

  it("knows a size by its usual spellings", () => {
    expect([sizeNamed("size m", SIZES), sizeNamed("2xl", SIZES), sizeNamed("x l", SIZES), sizeNamed("", SIZES)]).toEqual(["M", "XXL", "XL", null])
    expect(sizeNamed("4", ["2 tuổi", "4 tuổi"])).toBe("4 tuổi")
  })
})
