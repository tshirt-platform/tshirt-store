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

  it("is read under a title, by longer headings, and as many times as it says", () => {
    expect(read("DANH SÁCH LỚP 12A\t\t\t\t\nSTT\tTên học sinh\tSố áo\tSize\tSố lượng\n1\tAn\t07\tM\t2")).toEqual([["An", "07", "M", undefined], ["An", "07", "M", undefined]])
    expect(read("Họ tên HS\tLớp\tSize áo\nAn\t12A\tM")).toEqual([["An", "", "M", undefined]])
    expect(read("Cầu thủ\tSố\tSize\nAn\t9\tM")).toEqual([["An", "9", "M", undefined]])
  })

  it("does not take people for headings", () => {
    expect(read("Hồ Văn An\tM\nCô Lan\tL")).toEqual([["Hồ Văn An", "", "M", undefined], ["Cô Lan", "", "L", undefined]])
    expect(read("Cô Lan\tM\nSơn\tL")).toEqual([["Cô Lan", "", "M", undefined], ["Sơn", "", "L", undefined]])
  })

  it("takes the given name where a list has it in a column of its own", () => {
    for (const first of ["Họ đệm", "Họ và tên đệm", "Họ lót", "Họ và đệm"]) {
      expect(read(`STT\t${first}\tTên\tSize\n1\tNguyễn Văn\tAn\tM`)).toEqual([["An", "", "M", undefined]])
    }
  })

  it.each(["Tên lớp: 12A1", "Size áo lớp 12A1", "Số áo đội bóng"])("does not take the title %s for the headings", (title) => {
    expect(read(`${title}\t\t\nTên\tSố\tSize\nAn\t7\tM\nBình\t8\tL`)).toEqual([["An", "7", "M", undefined], ["Bình", "8", "L", undefined]])
    expect(read(`${title}\t\nHọ tên\tLớp\nAn\tA`)).toEqual([["An", "", null, undefined]])
  })

  it("keeps a first person whose name looks like a heading", () => {
    for (const name of ["Sò", "Cơ", "Tên Khánh"]) expect(read(`${name}\tM\nAn\tL`)[0]).toEqual([name, "", "M", undefined])
  })

  it("loses nobody called Tống, and nobody whose size is written out", () => {
    expect(read("Tống Công Minh\tM\nAn\tL").map(([n]) => n)).toEqual(["Tống Công Minh", "An"])
    expect(read("Họ tên\tSize\nTống Sơn\tM\nTống Số\tL\nAn\tL").map(([n]) => n)).toEqual(["Tống Sơn", "Tống Số", "An"])
    expect(read("An\tSize M\nBình\tSize L")).toEqual([["An", "", "M", undefined], ["Bình", "", "L", undefined]])
    expect(read("An\tSize 1\nBình\tSize 2", ["Size 1", "Size 2"])).toEqual([["An", "", "Size 1", undefined], ["Bình", "", "Size 2", undefined]])
  })

  it.each(["Size XXXL", "Size 5", "Size M (nữ)", "XXXL", "Cỡ 3XL", "size 110"])("keeps a first person with the size %s, made or not", (size) => {
    for (const name of ["An", "Sò", "Tên Khánh"]) {
      expect(read(`${name}\t${size}\nBình\tL`)).toHaveLength(2)
      expect(read(`${size}\t${name}\nL\tBình\nM\tChi`).map(([n]) => n)).toContain(name)
    }
  })

  it("takes a heading that lists the sizes, and commas in a note for no columns", () => {
    expect(read("Họ tên\tSize (S, M, L)\nAn\tM")).toEqual([["An", "", "M", undefined]])
    expect(read("Tên;Size;Ghi chú\nAn;M;giao sớm, gọi trước, tầng 3, cổng B")).toEqual([["An", "", "M", undefined]])
  })

  it("does not print the count of rows under S.T.T, and takes the size of the shirt, not of the trousers", () => {
    for (const first of ["S.T.T", "S.TT", "STT"]) expect(read(`${first}\tHọ tên\tSố áo\tSize\n1\tAn\t7\tM\n2\tBình\t9\tL`)).toEqual([["An", "7", "M", undefined], ["Bình", "9", "L", undefined]])
    expect(read("Họ tên\tSize quần\tSize áo\nAn\tXL\tM")).toEqual([["An", "", "M", undefined]])
    expect(read("Họ tên\tSize áo thun\nAn\t110", ["110", "120"])).toEqual([["An", "", "110", undefined]])
    expect(read("Cô Năm\tM\nAn\tL").map(([n]) => n)).toEqual(["Cô Năm", "An"])
  })

  it.each(["Size 2026", "Size (M)"])("knows the headings next to %s, and prints no row count", (size) => {
    expect(read(`STT\tHọ tên\tSố áo\t${size}\n1\tAn\t7\tM\n2\tBình\t9\tL`).map(([n, no]) => [n, no])).toEqual([["An", "7"], ["Bình", "9"]])
  })

  it.each(["Size: XXL", "Size M-nữ", "Size M/nữ", "Size 5-6", "size nam XL"])("keeps a first person with the size written %s", (size) => {
    expect(read(`An\t${size}\nBình\tL`)).toHaveLength(2)
    expect(read(`DANH SÁCH\t\nAn\t${size}\nBình\tL`).map(([n]) => n)).toContain("An")
  })

  it("prints no row count, however it is written, and no size of trousers", () => {
    const people = [["An", "7", "M", undefined], ["Bình", "9", "L", undefined]]
    expect(read("01\tAn\t7\tM\n02\tBình\t9\tL")).toEqual(people)
    expect(read("5\tAn\t7\tM\n6\tBình\t9\tL")).toEqual(people)
    expect(read("Số\tHọ tên\tSố áo\tSize\n1\tAn\t7\tM\n2\tBình\t9\tL")).toEqual(people)
    expect(read("Họ tên\tQuần\tÁo\nAn\tM\tL")).toEqual([["An", "", "L", undefined]])
  })

  it("says which row it took for the headings", () => {
    expect(guessColumns(readTable("Họ tên\tSize\nAn\tM"), SIZES).head).toEqual(["Họ tên", "Size"])
    expect(guessColumns(readTable("An\tM\nBình\tL"), SIZES).head).toBeNull()
  })

  it("reads quantities with a unit, a lone heading, a saint's name and a CSV below a title", () => {
    expect(read("Tên\tSL\tSize\nAn\t2 cái\tM")).toHaveLength(2)
    expect(read("Họ tên\t\nAn\tM")).toEqual([["An", "", "M", undefined]])
    expect(read("Tên thánh\tHọ tên\tSize\nMaria\tAn\tM")[0][0]).toBe("An")
    expect(read("Danh sách lớp\nTên;Số;Size\nAn;7;M\nTổng;;")).toEqual([["An", "7", "M", undefined]])
  })

  it("leaves out years, totals and who wants none", () => {
    expect(read("Họ tên\tNăm sinh\tSize\tSố lượng\nAn\t2010\tM\t1\nChi\t2011\tS\t0\nTổng cộng\t\t\t1")).toEqual([["An", "", "M", undefined]])
  })

  it("does not print the count of the rows", () => {
    expect(read("1\tAn\tM\n2\tMinh\tL")).toEqual([["An", "", "M", undefined], ["Minh", "", "L", undefined]])
    expect(read("An\t1\tM\nMinh\t2\tL")).toEqual([["An", "1", "M", undefined], ["Minh", "2", "L", undefined]])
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
