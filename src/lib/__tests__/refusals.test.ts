import { describe, expect, it } from "vitest"
import { refusalText } from "../refusals"

/** What the editor and the cart can be told (tshirt-backend: lib/ai-pictures, api/store/designs, lib/site/quantity) */
const CODES = [
  "ai_resting", "ai_failed", "ai_busy", "ai_refused", "ai_timeout", "ai_still_running", "ai_shop_limit", "ai_customer_limit",
  "ai_network_limit", "ai_address_limit", "ai_not_a_person", "ai_prompt_short", "ai_request_invalid", "ai_job_gone",
  "ai_pictures_busy", "ai_picture_gone", "ai_picture_unread", "too_many_uploads", "upload_invalid", "upload_too_large",
  "upload_bad_file", "storage_missing", "storage_failed", "design_not_found", "design_unread", "too_many_tries",
]

describe("refusalText", () => {
  it("has a text for every code", () => {
    for (const code of CODES) expect(refusalText({ code }), code).toMatch(/\S.*[^}]$/)
  })

  it("fills in what the backend sends along, and leaves it to its message when that is missing", () => {
    expect(refusalText({ code: "ai_brand", values: { brand: "Nike" } })).toContain("“Nike”")
    expect(refusalText({ code: "ai_prompt_long", values: { count: 400 } })).toContain("400")
    expect(refusalText({ code: "too_many_of_one", values: { most: 20 } })).toContain("20")
    expect(refusalText({ code: "discount_minimum", values: { from: 300000, missing: 101000 } })).toMatch(/300\.000.*101\.000/)
    for (const code of ["ai_brand", "ai_prompt_long", "too_many_of_one", "discount_minimum"]) expect(refusalText({ code })).toBeNull()
  })
})
