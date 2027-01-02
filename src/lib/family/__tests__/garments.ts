import type { PrintConfigMeta } from "@tshirt-platform/shared"

/** The same shirt for a child: every measurement at two thirds */
export const kids = (config: PrintConfigMeta): PrintConfigMeta => ({
  ...config,
  size_chart: config.size_chart.map((row) => ({ ...row, chest: row.chest * 0.66, length: row.length * 0.66 })),
  neck_drop_front_cm: config.neck_drop_front_cm * 0.8,
  print: undefined,
})

/** A shirt with a frame on the front only */
export const collarless = (config: PrintConfigMeta): PrintConfigMeta => ({
  ...config,
  print: { method: "dtf", frames: { front: { width_mm: 300, height_mm: 400, top_mm: 50, left_mm: 0 } } } as unknown as PrintConfigMeta["print"],
})
