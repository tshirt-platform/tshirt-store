import { describe, expect, it } from "vitest"
import { hexToRgb } from "../tint"

describe("hexToRgb", () => {
  it("parses with and without the hash", () => {
    expect(hexToRgb("#1F2A44")).toEqual([31, 42, 68])
    expect(hexToRgb("C8102E")).toEqual([200, 16, 46])
  })

  it("rejects malformed colours", () => {
    expect(() => hexToRgb("#fff")).toThrow(RangeError)
    expect(() => hexToRgb("nope")).toThrow(RangeError)
  })
})
