import { medusa } from "@/lib/medusa"
import { inTime } from "./fetch"
import { remembered } from "./remember"

const region = remembered(async () => {
  const { regions } = await inTime(medusa.store.region.list({ limit: 1 }))
  const [first] = regions as { id: string }[]
  if (!first) throw new Error("The backend has no region")
  return first.id
}, 5 * 60_000)

/** Prices are only calculated for a region; the store sells in one, and it hardly ever changes */
export const getRegionId = (): Promise<string> => region.get()
