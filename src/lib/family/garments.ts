import type { GarmentContext } from "@/lib/print/garment"
import { garmentOf, type RawDetail } from "@/lib/product/detail"
import { allProducts, inTime } from "@/lib/product/fetch"
import { getRegionId } from "@/lib/product/region"
import { remembered } from "@/lib/product/remember"
import { VARIANT_FIELDS } from "@/lib/product/variants"
import { canJoin } from "./place"

const load = (): Promise<GarmentContext[]> =>
  inTime((async () => {
    const fields = `id,title,handle,metadata,${VARIANT_FIELDS}`
    return (await allProducts<RawDetail>({ region_id: await getRegionId(), fields })).map(garmentOf)
  })())

const recent = remembered(load, 60_000)

/** What people in a group can wear. Server only, up to a minute old */
export const groupGarments = async (): Promise<GarmentContext[]> => (await recent.get()).filter(canJoin)
