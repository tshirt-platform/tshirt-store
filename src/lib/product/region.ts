import { medusa } from "@/lib/medusa"
import { inTime } from "./fetch"

/** Prices are only calculated for a region; the store sells in one */
export async function getRegionId(): Promise<string> {
  const { regions } = await inTime(medusa.store.region.list({ limit: 1 }))
  const region = (regions as Array<{ id: string }>)[0]
  if (!region) throw new Error("The backend has no region")
  return region.id
}
