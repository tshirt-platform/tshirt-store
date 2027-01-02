import type { GarmentContext } from "@/lib/print/garment"

type Choice = Pick<GarmentContext, "productId" | "color" | "size">

const choiceOf = ({ color, size }: Choice) =>
  new URLSearchParams({ ...(color.name ? { color: color.name } : {}), ...(size ? { size } : {}) }).toString()

/** The editor, in the colour and size chosen */
export const designHref = (garment: Choice) => `/design/${garment.productId}?${choiceOf(garment)}`

/** The editor with the places for names and numbers open */
export const namesHref = (garment: Choice) => `${designHref(garment)}&panel=names`

/** The product's own page, as it was left */
export const productHref = (garment: Choice) => `/products/${garment.productId}?${choiceOf(garment)}`

/** A group in which everyone has a picture of their own, starting with this garment */
export const familyHref = (garment: Choice) => `/group/${garment.productId}?${choiceOf({ ...garment, size: null })}`

/** The same for a group that is in the cart already */
export const editFamilyHref = (productId: string, groupId: string) => `/group/${productId}?${new URLSearchParams({ edit: groupId })}`
