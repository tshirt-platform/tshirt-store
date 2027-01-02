import { create } from "zustand"
import { friendlyError, ShownError } from "@/lib/errors"
import { t } from "@/lib/texts"
import * as api from "./api"
import { memberOf, withDesign } from "./groups"
import { clampQuantity, itemCount, type CartLine } from "./line-item"
import { typedCode } from "./totals"

interface CartState {
  cart: api.Cart | null
  status: "idle" | "loading" | "ready" | "error"
  /** Line being changed, so its row can show a spinner */
  busyLineId: string | null
  error: string | null
  /** Changes the server has not answered yet: until then the amounts on screen are the old ones */
  pending: number
  /** A code that stopped working by itself, so the customer can be told */
  droppedCode: string | null
  /** A cart that turned out to be an order the customer has not seen yet */
  placedCartId: string | null
  hydrate: () => Promise<void>
  /** Loads the cart only if this visitor already has one (header badge) */
  restore: () => Promise<void>
  addDesign: (input: {
    variantId: string
    quantity: number
    metadata: Record<string, unknown>
  }) => Promise<void>
  /** A group as a whole, in place of what the cart had of it */
  putGroup: (groupId: string, items: api.GroupItem[]) => Promise<void>
  removeGroup: (groupId: string) => Promise<void>
  setQuantity: (lineId: string, quantity: number) => Promise<void>
  replaceDesign: (lineId: string, metadata: Record<string, unknown>) => Promise<void>
  remove: (lineId: string) => Promise<void>
  applyCode: (code: string, email?: string | null) => Promise<void>
  removeCode: () => Promise<void>
  setDelivery: (optionId: string) => Promise<void>
  /** Forgets a cart once its order is on screen */
  clear: (cartId: string) => void
}

/** What is changed when it is not a line. Like a line, it is not repeated on a new cart once this one is ordered */
const WHOLE_CART = "cart"

export const useCartStore = create<CartState>((set, get) => {
  // One change at a time: an answer that overtook another would put old amounts back
  let last: Promise<unknown> = Promise.resolve()
  async function inTurn(run: () => Promise<api.Cart>): Promise<api.Cart> {
    const before = last
    const mine = before.then(run)
    last = mine.catch(() => {})
    set((s) => ({ pending: s.pending + 1 }))
    try {
      return await mine
    } finally {
      set((s) => ({ pending: s.pending - 1 }))
    }
  }

  /** The code the cart had and lost by itself, if any */
  const lost = (before: api.Cart | null, after: api.Cart): Partial<CartState> => {
    const code = typedCode(before)
    return code && before?.id === after.id && after.items.length > 0 && typedCode(after) === null ? { droppedCode: code } : {}
  }

  /** Runs a cart change, keeping the previous cart if it fails */
  async function mutate(
    lineId: string | null,
    optimistic: ((cart: api.Cart) => api.Cart) | null,
    run: (cartId: string, cart: api.Cart) => Promise<api.Cart>
  ): Promise<void> {
    if (!get().cart) await get().hydrate()
    const previous = get().cart
    if (!previous) throw new ShownError(get().error ?? t("cart.error.open"))

    set({ busyLineId: lineId, error: null, ...(optimistic ? { cart: optimistic(previous) } : {}) })
    try {
      const cart = await inTurn(() => run(previous.id, previous))
      set({ cart, busyLineId: null, ...lost(previous, cart) })
    } catch (e) {
      if (await api.isPlaced(previous.id)) {
        // Ordered from another tab, or the answer to the order got lost
        set({ cart: null, busyLineId: null })
        await get().hydrate()
        if (lineId === null && get().cart) return mutate(null, null, run)
        throw new ShownError(t("cart.error.ordered"))
      }
      set({ ...(optimistic ? { cart: previous } : {}), busyLineId: null, error: friendlyError(e, t("cart.error.update")) })
      throw e
    }
  }

  return {
    cart: null,
    status: "idle",
    busyLineId: null,
    error: null,
    pending: 0,
    droppedCode: null,
    placedCartId: null,

    hydrate: async () => {
      set({ status: "loading", error: null })
      try {
        const stored = await api.loadOrCreateCart()
        // Without an answer the amounts of before are shown; the server checks them again when ordering
        const cart = stored.items.length > 0 ? await inTurn(() => api.refreshDiscounts(stored.id)).catch(() => stored) : stored
        set({ cart, status: "ready", placedCartId: api.readPlacedCartId(), ...lost(stored, cart) })
      } catch (e) {
        set({ status: "error", error: friendlyError(e, t("cart.error.load")) })
      }
    },

    restore: async () => {
      if (get().cart) return
      const cart = await api.loadExistingCart()
      if (cart) set({ cart, status: "ready" })
    },

    addDesign: ({ variantId, quantity, metadata }) =>
      mutate(null, null, (id) => api.addLine(id, { variantId, quantity: clampQuantity(quantity), metadata })),

    putGroup: (groupId, items) => mutate(null, null, (id) => api.putGroup(id, groupId, items)),

    removeGroup: (groupId) => mutate(groupId, null, (id) => api.removeGroup(id, groupId)),

    setQuantity: (lineId, quantity) => {
      const q = clampQuantity(quantity)
      return mutate(
        lineId,
        (cart) => ({ ...cart, items: cart.items.map((l) => (l.id === lineId ? { ...l, quantity: q } : l)) }),
        (id) => api.updateLine(id, lineId, { quantity: q })
      )
    },

    replaceDesign: (lineId, metadata) =>
      mutate(lineId, null, (id, cart) => {
        const line = cart.items.find((l) => l.id === lineId)
        if (!line) throw new ShownError(t("cart.error.gone"))
        const group = memberOf(line)
        // One design in many sizes: the new one is for all of them
        if (group?.kind === "sizes") return api.putGroup(id, group.id, withDesign(cart.items, group.id, metadata))
        // Medusa would keep the old name on the line, and everyone else the old design
        if (group) throw new ShownError(t("names.framesGone"))
        return api.updateLine(id, lineId, { quantity: line.quantity, metadata })
      }),

    remove: (lineId) =>
      mutate(
        lineId,
        (cart) => ({ ...cart, items: cart.items.filter((l) => l.id !== lineId) }),
        (id) => api.removeLine(id, lineId)
      ),

    applyCode: async (code, email = null) => {
      await mutate(WHOLE_CART, null, (id) => api.enterCode(id, code, email))
      set({ droppedCode: null })
    },

    removeCode: async () => {
      await mutate(WHOLE_CART, null, (id) => api.dropCode(id))
      set({ droppedCode: null })
    },

    setDelivery: (optionId) => mutate(WHOLE_CART, null, (id) => api.setDelivery(id, optionId)),

    clear: (cartId) => {
      api.forgetCart(cartId)
      set((s) => ({
        placedCartId: s.placedCartId === cartId ? null : s.placedCartId,
        ...(s.cart?.id === cartId ? { cart: null, status: "idle", busyLineId: null, error: null } : {}),
      }))
    },
  }
})

// A fresh [] per call would make React think the store changed on every render
const NO_ITEMS: CartLine[] = []
export const selectItems = (s: CartState): CartLine[] => s.cart?.items ?? NO_ITEMS
export const selectCount = (s: CartState): number => itemCount(selectItems(s))
