import { beforeEach, describe, expect, it, vi } from "vitest"
import { newRow } from "../fields"
import { useNames } from "../names.store"
import type { NameList } from "../types"

const storage = new Map<string, string>()
vi.stubGlobal("localStorage", {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k),
})

const names = () => useNames.getState().list.rows.map((r) => r.name)
const rows = (...of: string[]) => of.map((name) => newRow({ name }))
const group = (...of: string[]): NameList => ({ id: "g1", label: "", capitals: true, rows: rows(...of) })

describe("lists of names", () => {
  beforeEach(() => {
    storage.clear()
    useNames.getState().close()
  })

  it("come back with the id they had: ordering again replaces the group instead of adding another", () => {
    const { open, change, close } = useNames.getState()
    open("p")
    change({ rows: rows("An") })
    const { id } = useNames.getState().list
    close()
    open("p")
    expect(names()).toEqual(["An"])
    expect(useNames.getState().list.id).toBe(id)
    useNames.getState().forget("p")
    open("p")
    expect(names()).toEqual(["", "", ""])
    expect(useNames.getState().list.id).not.toBe(id)
  })

  it("out of the cart leave the one being typed alone, and are read anew after the editor was left", () => {
    const { open, change, close } = useNames.getState()
    open("p")
    change({ rows: rows("An") })
    open("p", group("Minh", "Chi"))
    change({ rows: rows("Someone else") })
    open("p", group("Minh", "Chi"))
    expect(names()).toEqual(["Someone else"])
    close()
    open("p", group("Minh"))
    expect(names()).toEqual(["Minh"])
    open("p")
    expect(names()).toEqual(["An"])
  })
})
