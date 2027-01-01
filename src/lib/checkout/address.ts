import { ShownError } from "@/lib/errors"
import { t } from "@/lib/texts"

export interface AddressOption {
  code: string
  name: string
}

async function getList(url: string, failure: string): Promise<AddressOption[]> {
  const res = await fetch(url)
  if (!res.ok) throw new ShownError(failure)
  const body = (await res.json()) as { items?: AddressOption[] }
  return body.items ?? []
}

export const fetchProvinces = () =>
  getList("/api/address/provinces", t("form.error.provinces"))

export const fetchWards = (provinceCode: string) =>
  getList(
    `/api/address/provinces/${encodeURIComponent(provinceCode)}/wards`,
    t("form.error.wards")
  )
