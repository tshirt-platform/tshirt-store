"use client"

import { Component, type ReactNode } from "react"
import { t } from "@/lib/texts"

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class EditorErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    // An error-tracking service can hook in here later
    console.error("[editor error]", error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="flex h-dvh flex-col items-center justify-center gap-4 bg-stage p-8 text-center">
          <h2 className="display text-4xl">{t("editor.stuck.title")}</h2>
          <p className="max-w-md">{t("editor.stuck.advice")}</p>
          <button type="button" onClick={() => window.location.reload()} className="h-12 bg-ink px-5 font-semibold text-white">
            {t("editor.reload")}
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
