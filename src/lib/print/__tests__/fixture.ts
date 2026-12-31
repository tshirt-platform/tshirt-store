import { DEFAULT_PRINT_CONFIG_META, panelRow, type PrintSetup } from "@tshirt-platform/shared"
import { resolveGarment } from "../resolve-garment"

export const SCREEN: Omit<PrintSetup, "frames"> = { method: "screen", dpi: 200, min_image_dpi: 100, min_line_mm: 0.5, max_colors: 3 }

/** A logo of 9 x 9 cm on the chest, and nothing on the back */
export const CHEST_LOGO = { width_mm: 90, height_mm: 90, top_mm: 60, offset_x_mm: 100 }

export const withPrint = (over: Record<string, unknown>, print: unknown, search = {}) =>
  resolveGarment({ productId: "p", metadata: { print_config: { ...DEFAULT_PRINT_CONFIG_META, ...over, print } }, search })

export const polo = (search = {}) => withPrint({ shirt_type: "polo" }, { ...SCREEN, frames: { front: CHEST_LOGO } }, search)

export const tote = () =>
  withPrint(
    { shirt_type: "tote", size_chart: [panelRow("Vừa", 36, 40)], neck_drop_front_cm: 0, neck_drop_back_cm: 0 },
    { ...SCREEN, frames: { front: { width_mm: 260, height_mm: 100, top_mm: 60, offset_x_mm: 0 } } }
  )
