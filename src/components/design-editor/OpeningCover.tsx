"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import type { Failure } from "@/hooks/useLoadSavedDesign"
import type { DraftPhase } from "@/hooks/useRestoreDraft"
import { reloadPage } from "@/lib/reload"
import { lazyTexts, t } from "@/lib/texts"

const SECOND = "min-h-11 px-3 font-semibold underline underline-offset-4"

/** Loads the whole page again: a file of code or a font that failed once would fail for good otherwise */
function RetryButton({ onNothing }: { onNothing: () => void }) {
  const [trying, setTrying] = useState(false)
  return (
    <button
      type="button"
      autoFocus
      // Stays where it is and takes no second click, or that would land on whatever comes next
      aria-disabled={trying}
      onClick={() => {
        if (trying) return
        setTrying(true)
        void reloadPage().then((going) => {
          if (going) return
          setTrying(false)
          onNothing()
        })
      }}
      className="h-13 w-60 bg-ink px-6 text-lg font-semibold text-white aria-disabled:bg-ink-2"
    >
      {trying ? t("open.trying") : t("open.retry")}
    </button>
  )
}

/**
 * Over the editor until a saved design is on the canvas. Anything drawn or saved before that would be mixed up
 * with it. The words grow upwards and the buttons keep their places, so nothing moves under a finger.
 */
function Cover({ title, advice, canRetry, children }: { title: string; advice?: string; canRetry: boolean; children: ReactNode }) {
  const [nothing, setNothing] = useState(false)
  return (
    <div className="fixed inset-0 z-50 grid grid-rows-[minmax(0,1fr)_minmax(9rem,1fr)] justify-items-center gap-6 bg-stage/97 px-6 text-center">
      <div role="status" className="max-w-sm self-end">
        <p className="text-2xl leading-tight font-semibold">{title}</p>
        {advice && <p className="mt-3">{nothing ? t("open.offline") : advice}</p>}
      </div>
      <div className="flex flex-col items-center gap-3">
        <div className="h-13">{canRetry && <RetryButton onNothing={() => setNothing(true)} />}</div>
        {children}
      </div>
    </div>
  )
}

const LINE_TEXT: Record<Failure, { title: string; advice: string }> = {
  gone: lazyTexts({ title: "open.cart.gone", advice: "open.cart.goneAdvice" }),
  unreachable: lazyTexts({ title: "open.cart.failed", advice: "open.cart.failedAdvice" }),
  broken: lazyTexts({ title: "open.cart.broken", advice: "open.cart.brokenAdvice" }),
}

export function LineCover({ failed }: { failed: Failure | null }) {
  const text = failed ? LINE_TEXT[failed] : { title: t("open.cart") }
  return (
    <Cover {...text} canRetry={failed !== null && failed !== "gone"}>
      <Link href="/cart" className={`${SECOND} grid place-items-center`}>{t("editor.toCart")}</Link>
    </Cover>
  )
}

const DRAFT_TEXT: Record<Exclude<DraftPhase, "idle">, { title: string; advice?: string }> = {
  opening: lazyTexts({ title: "open.draft" }),
  failed: lazyTexts({ title: "open.draft.failed", advice: "open.draft.failedAdvice" }),
  broken: lazyTexts({ title: "open.draft.broken", advice: "open.draft.brokenAdvice" }),
}

export function DraftCover({ phase, onSkip, onForget }: { phase: Exclude<DraftPhase, "idle">; onSkip: () => void; onForget: () => void }) {
  return (
    <Cover {...DRAFT_TEXT[phase]} canRetry={phase !== "opening"}>
      {phase === "broken" ? (
        <button type="button" onClick={onForget} className={SECOND}>{t("open.draft.forget")}</button>
      ) : (
        <button type="button" onClick={onSkip} className={SECOND}>{t("open.fresh")}</button>
      )}
    </Cover>
  )
}
