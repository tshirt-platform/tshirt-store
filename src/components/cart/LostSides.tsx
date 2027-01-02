import { lostSides, sideLabel, type CartLine } from "@/lib/cart/line-item"
import { t } from "@/lib/texts"

/** Tells that the product is no longer printed on a side this design uses */
export function LostSides({ line }: { line: CartLine }) {
  const lost = lostSides(line).map((side) => sideLabel(side).toLowerCase())
  if (lost.length === 0) return null
  return (
    <p role="alert" className="mt-2 bg-sun px-3 py-2 text-sm font-semibold">
      {t("cart.line.lostSides", { sides: lost.length > 1 ? t("side.both", { first: lost[0], second: lost[1] }) : lost[0] })}
    </p>
  )
}
