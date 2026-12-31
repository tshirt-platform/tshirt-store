import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { getRegionId } from "../region"

vi.mock("@/lib/medusa", () => ({ medusa: { store: { region: { list: () => new Promise(() => undefined) } } } }))
beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

it("gives up on a backend that never answers, so the page can say so", async () => {
  const asked = expect(getRegionId()).rejects.toThrow("did not answer")
  await vi.advanceTimersByTimeAsync(10_000)
  await asked
})
