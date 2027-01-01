"use client"

import { RouteError, type RouteErrorProps } from "@/components/common/RouteError"
import { t } from "@/lib/texts"

export default function ProductsError(props: RouteErrorProps) {
  return <RouteError {...props} title={t("error.products.title")} advice={t("error.products.advice")} />
}
