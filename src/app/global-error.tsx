"use client"

import { useEffect } from "react"
import { t } from "@/lib/texts"

// Replaces the root layout when it fails, so it brings its own html and body. The shop's own words may not have
// reached the browser then, which is no reason to complain about a difference
export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    console.error("[global error]", error)
  }, [error])

  return (
    <html lang="vi">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "6rem 1rem" }}>
        <h1 suppressHydrationWarning style={{ fontSize: "1.25rem" }}>{t("error.title")}</h1>
        <p suppressHydrationWarning style={{ color: "#666", margin: "0.75rem auto 1.5rem", maxWidth: "44ch" }}>{t("error.advice")}</p>
        <button
          suppressHydrationWarning
          onClick={unstable_retry}
          style={{ background: "#1a1a1a", color: "#fff", border: 0, borderRadius: 8, padding: "0.6rem 1.2rem", cursor: "pointer" }}
        >
          {t("error.retry")}
        </button>
      </body>
    </html>
  )
}
