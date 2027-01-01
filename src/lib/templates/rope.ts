import type { DesignTemplate } from "@/lib/canvas/templates"
import { showpiece, type CatalogItem } from "@/lib/product/catalog"
import { designSettings } from "@/lib/site/design"
import { templatesFor } from "./list"

/** The editor lists them all */
const ON_THE_ROPE = 16

/** What hangs on the home page: the shirt it is shown on, and the templates offered for it */
export async function ropeOf(coming: Promise<CatalogItem[]>): Promise<{ shirt: CatalogItem | null; templates: DesignTemplate[] }> {
  const shirt = showpiece(await coming, designSettings().productId)
  return { shirt, templates: (await templatesFor(shirt?.id)).slice(0, ON_THE_ROPE) }
}
