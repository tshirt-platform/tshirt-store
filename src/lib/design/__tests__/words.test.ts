import { describe, expect, it } from "vitest"
import { MAX_WORDS_LENGTH, stackWords } from "../words"

describe("stackWords", () => {
  it("stacks a sentence into short lines without losing a word", () => {
    expect(stackWords("Ế nhưng có áo")).toBe("Ế NHƯNG\nCÓ ÁO")
    expect(stackWords("  Sài   Gòn không ngủ ").split(/\s+/)).toEqual(["SÀI", "GÒN", "KHÔNG", "NGỦ"])
  })

  it("keeps a long word whole and an empty sentence empty", () => {
    expect(stackWords("Nghiêngngả")).toBe("NGHIÊNGNGẢ")
    expect(stackWords("   ")).toBe("")
  })

  it("does not trust the length of what a link brings", () => {
    expect(stackWords("a".repeat(500)).length).toBe(MAX_WORDS_LENGTH)
  })
})
