import { medusa } from "@/lib/medusa"

const PER_REQUEST = 100
const PATIENCE_MS = 15_000

/** A backend that takes the call and never answers would leave the page loading for ever */
export function inTime<T>(work: Promise<T>, ms = PATIENCE_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The backend did not answer in time")), ms)
    work.then(resolve, reject).finally(() => clearTimeout(timer))
  })
}

/** Every product of the shop, however many there are: the backend hands out a hundred at a time */
export async function allProducts<T>(query: Record<string, unknown>): Promise<T[]> {
  const page = async (offset: number) => {
    // Without an order of its own a list may show one product on two pages and another on none
    const answer = await inTime(medusa.store.product.list({ ...query, limit: PER_REQUEST, offset, order: "id" }))
    return { products: answer.products as unknown as T[], count: answer.count }
  }
  const first = await page(0)
  const offsets = Array.from({ length: Math.max(0, Math.ceil(first.count / PER_REQUEST) - 1) }, (_, i) => (i + 1) * PER_REQUEST)
  const rest = await Promise.all(offsets.map(page))
  return [first, ...rest].flatMap((p) => p.products)
}
