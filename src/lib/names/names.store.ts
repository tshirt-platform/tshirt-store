import { create } from "zustand"
import type { CartLine } from "@/lib/cart/line-item"
import { memberOf } from "@/lib/cart/groups"
import { readDesign } from "@/lib/cart/line-item"
import { newRow } from "./fields"
import type { NameList, NameRow } from "./types"

/** Lists being typed are kept on this device, one per product: nobody types thirty names twice */
const keyOf = (productId: string) => `tshirt.names.v1.${productId}`
const FIRST_ROWS = 3

const emptyList = (): NameList => ({ id: crypto.randomUUID(), label: "", capitals: true, rows: Array.from({ length: FIRST_ROWS }, () => newRow()) })
const text = (v: unknown): string => (typeof v === "string" ? v : "")

function readKept(productId: string): NameList {
  try {
    const kept = JSON.parse(localStorage.getItem(keyOf(productId)) ?? "null") as Partial<NameList> | null
    if (!kept || !Array.isArray(kept.rows) || kept.rows.length === 0) return emptyList()
    const rows = (kept.rows as Partial<NameRow>[]).map(({ name, number, size, unknownSize }) =>
      newRow({ name: text(name), number: text(number), size: text(size) || null, ...(text(unknownSize) ? { unknownSize } : {}) }))
    return { id: text(kept.id) || crypto.randomUUID(), label: text(kept.label), capitals: kept.capitals !== false, rows }
  } catch {
    return emptyList()
  }
}

/** The list a group in the cart was ordered with */
export function listFromCart(lines: CartLine[], groupId: string): NameList | null {
  const own = lines.flatMap((line) => {
    const member = memberOf(line)
    return member?.id === groupId ? [{ line, member }] : []
  }).sort((a, b) => a.member.no - b.member.no)
  if (own.length === 0) return null
  const rows = own.flatMap(({ line, member }) =>
    Array.from({ length: line.quantity }, () =>
      newRow({ name: member.print_name ?? "", number: member.print_number ?? "", size: readDesign(line)?.garment?.size ?? null })))
  const names = rows.map((r) => r.name)
  return { id: groupId, label: own[0].member.label ?? "", capitals: names.every((n) => n === n.toLocaleUpperCase("vi")), rows }
}

interface NamesState {
  productId: string | null
  /** The group in the cart that is being changed; such a list is not kept on the device */
  groupId: string | null
  list: NameList
  /** A list out of the cart, or the one kept for this product */
  open: (productId: string, group?: NameList) => void
  change: (change: Partial<NameList>) => void
  /** The editor is left: a group is read from the cart again next time, which may have changed */
  close: () => void
  /** The list of this product was ordered */
  forget: (productId: string) => void
}

export const useNames = create<NamesState>((set, get) => ({
  productId: null,
  groupId: null,
  list: { id: "", label: "", capitals: true, rows: [] },

  open: (productId, group) => {
    const now = get()
    // Back from the editor: what was typed is still here
    if (now.productId === productId && now.groupId === (group?.id ?? null)) return
    set({ productId, groupId: group?.id ?? null, list: group ?? readKept(productId) })
  },

  change: (change) => {
    const { productId, groupId, list } = get()
    const next = { ...list, ...change }
    set({ list: next })
    if (!productId || groupId) return
    try {
      localStorage.setItem(keyOf(productId), JSON.stringify(next))
    } catch {
      // Storage is full or blocked: the list lives as long as the page
    }
  },

  close: () => set({ productId: null, groupId: null }),

  forget: (productId) => {
    try {
      localStorage.removeItem(keyOf(productId))
    } catch {
      // Nothing was kept either
    }
    // Another product may be open by now
    if (get().productId === productId) get().close()
  },
}))
