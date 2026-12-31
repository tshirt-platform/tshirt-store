import { afterEach, describe, expect, it, vi } from "vitest"
import { remembered } from "../remember"

afterEach(() => void vi.useRealTimers())

describe("remembered", () => {
  it("asks once for everyone, and again when the time is up", async () => {
    vi.useFakeTimers()
    const load = vi.fn(async () => load.mock.calls.length)
    const kept = remembered(load, 1000)
    expect(await Promise.all([kept.get(), kept.get()])).toEqual([1, 1])
    vi.advanceTimersByTime(1001)
    expect(await kept.get()).toBe(2)
  })

  it("does not keep a failure", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("away")).mockResolvedValue("here")
    const kept = remembered(load, 1000)
    await expect(kept.get()).rejects.toThrow("away")
    expect(await kept.get()).toBe("here")
  })
})
