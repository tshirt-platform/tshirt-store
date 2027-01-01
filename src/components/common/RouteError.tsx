"use client"

import { useEffect, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { t } from "@/lib/texts"

/** What Next hands to an error.tsx */
export interface RouteErrorProps {
  error: Error & { digest?: string }
  /** Asks the server again; `reset` alone would only show the same failure once more */
  unstable_retry: () => void
}

interface Props extends RouteErrorProps {
  title?: string
  advice?: string
  retryLabel?: string
}

/** Fallback for a route that threw: says so, logs it, and lets the visitor try again */
export function RouteError({
  error,
  unstable_retry: retry,
  title = t("error.title"),
  advice = t("error.advice"),
  retryLabel = t("error.retry"),
}: Props) {
  const [trying, startTransition] = useTransition()
  useEffect(() => {
    // An error-tracking service can hook in here later
    console.error("[route error]", error)
  }, [error])

  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-center gap-5 px-4 py-24 text-center">
      <h1 className="display text-6xl lg:text-8xl">{title}</h1>
      <p className="max-w-[44ch]">{advice}</p>
      <Button disabled={trying} onClick={() => startTransition(retry)} className="h-12 px-7 text-base">{trying ? t("error.trying") : retryLabel}</Button>
    </div>
  )
}
