import type { PrintMethod, PrintSetup } from "@tshirt-platform/shared"
import { formatCm } from "@/lib/design/problems"
import { lazyTexts, t } from "@/lib/texts"

/** How each way of printing works, for someone who has never seen it done. True of the method, whatever the shop */
const NAMES: Record<PrintMethod, string> = lazyTexts({
  dtf: "method.dtf.name",
  dtg: "method.dtg.name",
  screen: "method.screen.name",
  sublimation: "method.sublimation.name",
  vinyl: "method.vinyl.name",
})
const HOW: Record<PrintMethod, string> = lazyTexts({
  dtf: "method.dtf.how",
  dtg: "method.dtg.how",
  screen: "method.screen.how",
  sublimation: "method.sublimation.how",
  vinyl: "method.vinyl.how",
})

export function methodWords(setup: PrintSetup, lightClothOnly: boolean): { name: string; how: string; limits: string[] } {
  return {
    name: NAMES[setup.method],
    how: HOW[setup.method],
    limits: [
      ...(setup.max_colors === null ? [] : [t("product.print.colors", { count: setup.max_colors })]),
      ...(setup.min_line_mm > 0 ? [t("product.print.thin", { size: formatCm(setup.min_line_mm) })] : []),
      ...(lightClothOnly ? [t("product.print.lightOnly")] : []),
    ],
  }
}
