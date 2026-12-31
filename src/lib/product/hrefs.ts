import type { GarmentContext } from "@/lib/print/garment"

type Choice = Pick<GarmentContext, "productId" | "color" | "size">

const choiceOf = ({ color, size }: Choice) =>
  new URLSearchParams({ ...(color.name ? { color: color.name } : {}), ...(size ? { size } : {}) }).toString()

/** The editor, in the colour and size chosen */
export const designHref = (garment: Choice) => `/design/${garment.productId}?${choiceOf(garment)}`

/** The product's own page, as it was left */
export const productHref = (garment: Choice) => `/products/${garment.productId}?${choiceOf(garment)}`
