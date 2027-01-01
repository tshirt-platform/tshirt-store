import {
  findGarmentColor,
  isDarkCloth,
  parsePrintConfig,
  printableSides,
  type CartLineItemMetadata,
  type DesignAsset,
  type DesignSide,
  type GarmentColor,
} from "@tshirt-platform/shared"
import { isShirt } from "@/lib/print/garment-words"
import { maxQuantity } from "@/lib/site/selling"
import { lazyTexts, t } from "@/lib/texts"

/** The slice of a Medusa cart line item this store reads */
export interface CartLine {
  id: string
  title: string
  product_id?: string | null
  variant_id?: string | null
  quantity: number
  unit_price: number
  total?: number | null
  thumbnail?: string | null
  metadata?: Record<string, unknown> | null
  product?: { metadata?: Record<string, unknown> | null } | null
  adjustments?: { code?: string | null; amount?: number | null }[] | null
}

export interface DesignLine {
  designs: DesignAsset[]
  garment: CartLineItemMetadata["garment"] | null
}

function isDesignAsset(v: unknown): v is DesignAsset {
  if (typeof v !== "object" || v === null) return false
  const d = v as Record<string, unknown>
  return (
    (d.side === "front" || d.side === "back") &&
    typeof d.png_url === "string" &&
    typeof d.json_url === "string"
  )
}

/** Reads the design a customer saved on a line item; null for items without one */
export function readDesign(line: CartLine): DesignLine | null {
  const meta = line.metadata
  if (!meta) return null

  if (Array.isArray(meta.designs)) {
    const designs = meta.designs.filter(isDesignAsset)
    if (designs.length > 0) {
      const garment =
        typeof meta.garment === "object" && meta.garment !== null
          ? (meta.garment as CartLineItemMetadata["garment"])
          : null
      return { designs, garment }
    }
  }
  return null
}

/** The colour a line was ordered in, when the shop has renamed or dropped it since. The line still sells that cloth */
export function lostColor(design: DesignLine, colors: GarmentColor[]): GarmentColor | null {
  const { garment } = design
  if (!garment || findGarmentColor(garment.color_name, colors)) return null
  return {
    name: garment.color_name,
    hex: garment.color_hex,
    is_dark: isDarkCloth(garment.color_hex),
    needs_underbase: garment.needs_underbase,
    supplier_code: garment.supplier_color_code,
  }
}

/** Sides this design is on that the product is no longer printed on. A product we know nothing about has none */
export function lostSides(line: CartLine): DesignSide[] {
  const config = parsePrintConfig(line.product?.metadata?.print_config)
  if (!config) return []
  const printable = printableSides(config)
  return (readDesign(line)?.designs ?? []).map((d) => d.side).filter((side) => !printable.includes(side))
}

export function lineSubtotal(line: CartLine): number {
  return line.unit_price * line.quantity
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + lineSubtotal(l), 0)
}

export function itemCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0)
}

const SIDE_LABEL = lazyTexts({ front: "side.front", back: "side.back" })
export const sideLabel = (side: "front" | "back") => SIDE_LABEL[side]

/** Whether these are shirts and nothing else */
export const onlyShirts = (lines: CartLine[]): boolean =>
  lines.length > 0 && lines.every((l) => {
    const type = parsePrintConfig(l.product?.metadata?.print_config)?.shirt_type
    return type !== undefined && isShirt(type)
  })

/** What to count the lines in: "áo" when that is all there is */
export const pieceWord = (lines: CartLine[]): string => (onlyShirts(lines) ? t("noun.shirt") : t("noun.product"))

/** Image to show for a design: the preview, falling back to the print file */
export function previewOf(design: DesignAsset): string {
  return design.preview_url ?? design.png_url
}

export function clampQuantity(n: number): number {
  if (!Number.isFinite(n)) return 1
  return Math.min(maxQuantity(), Math.max(1, Math.floor(n)))
}

/** Where to send a customer to change a saved design */
export function editDesignHref(line: CartLine): string | null {
  if (!line.product_id) return null
  const params = new URLSearchParams({ edit: "true", lineItemId: line.id })
  if (line.variant_id) params.set("variantId", line.variant_id)
  const d = readDesign(line)
  if (d?.garment) {
    params.set("color", d.garment.color_name)
    params.set("size", d.garment.size)
  }
  params.set("qty", String(line.quantity))
  return `/design/${line.product_id}?${params.toString()}`
}
