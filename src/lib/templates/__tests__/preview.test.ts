import { describe, expect, it } from "vitest"
import { STARTER_LINES } from "@/lib/canvas/__tests__/starter-lines"
import { adminOrigins } from "../admin-origins"
import { askSchema } from "../preview-messages"

describe("adminOrigins", () => {
  it("is the backend and any address given on top, without what is no web address", () => {
    expect(adminOrigins("https://api.shop.vn/", " https://admin.shop.vn/app , https://api.shop.vn, *, javascript:alert(1)")).toEqual(["https://api.shop.vn", "https://admin.shop.vn"])
    expect(adminOrigins("http://localhost:9000", "")).toEqual(["http://localhost:9000"])
  })
})

describe("what the admin page may ask of the preview", () => {
  const cloth = { hex: "#141414", is_dark: true }
  const lines = STARTER_LINES.slice(0, 3)

  it("is to draw lines on cloth and to hand back a picture", () => {
    expect(askSchema.safeParse({ type: "template-preview:hello" }).success).toBe(true)
    expect(askSchema.safeParse({ type: "template-preview:draw", id: 1, lines, cloths: [cloth] }).success).toBe(true)
    expect(askSchema.safeParse({ type: "template-preview:export", id: 1, lines, cloth, size: 400 }).success).toBe(true)
  })

  it.each([
    ["another message", { type: "resize" }],
    ["nothing", null],
    ["a colour that is none", { type: "template-preview:draw", id: 1, lines, cloths: [{ hex: "url(x)", is_dark: true }] }],
    ["a huge picture", { type: "template-preview:export", id: 1, lines, cloth, size: 90_000 }],
    ["too many lines", { type: "template-preview:draw", id: 1, lines: Array(9).fill(lines[0]), cloths: [cloth] }],
  ])("is not %s", (_name, message) => {
    expect(askSchema.safeParse(message).success).toBe(false)
  })
})
