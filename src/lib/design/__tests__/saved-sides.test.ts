import { describe, expect, it } from "vitest"
import { droppedMessage, sortSides } from "../saved-sides"

describe("sortSides", () => {
  it("keeps what is printed and says what is not", () => {
    expect(sortSides({ front: "f", back: "b" }, ["front"])).toEqual({ sides: { front: "f" }, dropped: ["back"], first: "front" })
    expect(sortSides({ back: "b" }, ["front"])).toEqual({ sides: {}, dropped: ["back"], first: undefined })
    expect(sortSides({ front: "f", back: "b" }, ["front", "back"])).toMatchObject({ dropped: [], first: "front" })
  })
  it("tells the customer only when something was left out", () => {
    expect(droppedMessage([], ["front"])).toBeNull()
    expect(droppedMessage(["back"], ["front"])).toContain("không còn in mặt sau")
  })
})
