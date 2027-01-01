import { medusa } from "@/lib/medusa"

export interface ShippingChoice {
  id: string
  name: string
  description: string
  amount: number
}

interface RawShippingOption {
  id: string
  name: string
  amount?: number | null
  calculated_price?: { calculated_amount?: number | null } | null
  type?: { description?: string | null } | null
}

/** Cheapest first; the store ships to one country, so the options do not depend on the address form */
export async function listShippingChoices(cartId: string): Promise<ShippingChoice[]> {
  const { shipping_options } = await medusa.store.fulfillment.listCartOptions({ cart_id: cartId })
  return (shipping_options as RawShippingOption[])
    .map((o) => ({
      id: o.id,
      name: o.name,
      description: o.type?.description ?? "",
      amount: o.amount ?? o.calculated_price?.calculated_amount ?? 0,
    }))
    .sort((a, b) => a.amount - b.amount)
}
