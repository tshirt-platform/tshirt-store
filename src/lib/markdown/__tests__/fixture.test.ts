import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { parseMarkdown } from "../blocks"
import { work } from "../marks"
import fixture from "./fixture.json"

const hashOf = (name: string) => createHash("sha256").update(readFileSync(path.resolve(__dirname, "..", name))).digest("hex")

// tshirt-backend has the same fixture.json and runs the same checks on its copy of the parser
describe("the markdown shared with the admin", () => {
  it.each(Object.entries(fixture.files))("%s is the copy tshirt-backend has too (if it changed: copy it and fixture.json there)", (name, hash) => {
    expect(hashOf(name)).toBe(hash)
  })
  it.each(fixture.cases.map((c) => [c.source, c.blocks] as const))("reads %j", (source, blocks) => {
    expect(parseMarkdown(source)).toEqual(blocks)
  })

  it.each(fixture.heavy)("takes twice as long for twice as much of %j", (piece) => {
    const steps = (length: number) => {
      work.steps = 0
      parseMarkdown(piece.repeat(Math.ceil(length / piece.length)))
      return work.steps
    }
    const start = performance.now()
    const [half, whole] = [steps(25_000), steps(50_000)]
    expect(whole).toBeLessThan(half * 2.5 + 1000)
    expect(whole).toBeLessThan(50_000 * 30)
    // What is not counted as a step: this takes some 50 ms, and took many seconds where a part was quadratic
    expect(performance.now() - start).toBeLessThan(3000)
  })
})
