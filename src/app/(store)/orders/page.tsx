"use client"

import { useRouter } from "next/navigation"
import { OrderLookupForm } from "@/components/orders/OrderLookupForm"
import { rememberLookup } from "@/lib/orders/api"
import { t } from "@/lib/texts"

export default function OrderLookupPage() {
  const router = useRouter()

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="display text-6xl lg:text-8xl">{t("lookup.title")}</h1>
      <p className="text-muted-foreground mt-1 mb-6 text-sm">
        {t("lookup.advice")}
      </p>
      <OrderLookupForm
        onFound={(order, email) => {
          rememberLookup(order.id, email)
          router.push(`/orders/${encodeURIComponent(order.id)}`)
        }}
      />
    </div>
  )
}
