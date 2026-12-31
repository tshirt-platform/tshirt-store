import { describe, expect, it } from "vitest"
import { sizeLabel } from "../size-label"

describe("sizeLabel", () => {
  it.each(["S", "XXL", "3XL", "38", "110-S"])("names the code %s", (size) => expect(sizeLabel(size)).toBe(`size ${size}`))
  it("leaves a size in words alone", () => expect(sizeLabel("Một cỡ")).toBe("Một cỡ"))
})
