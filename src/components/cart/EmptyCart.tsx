import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { t } from "@/lib/texts"

export function EmptyCart() {
  return (
    <div className="flex flex-col items-center gap-4 inked border-dashed! py-20 text-center">
      <ShoppingBag className="text-muted-foreground size-12" />
      <div>
        <p className="font-semibold">{t("cart.empty.title")}</p>
        <p className="text-muted-foreground text-sm">{t("cart.empty.advice")}</p>
      </div>
      <Button asChild>
        <Link href="/products">{t("cart.empty.button")}</Link>
      </Button>
    </div>
  )
}
