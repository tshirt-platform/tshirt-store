"use client"

import { RouteError, type RouteErrorProps } from "@/components/common/RouteError"
import { t } from "@/lib/texts"

/** Loads the page anew: a piece of the editor that failed to arrive is not asked for a second time */
export default function EditorRouteError(props: RouteErrorProps) {
  return (
    <RouteError
      {...props}
      unstable_retry={() => window.location.reload()}
      title={t("editor.failed.title")}
      advice={t("editor.failed.advice")}
      retryLabel={t("editor.reload")}
    />
  )
}
