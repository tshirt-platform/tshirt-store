"use client"

import { useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import { useOrderScene } from "@/hooks/useOrderScene"
import type { Bought } from "@/lib/orders/artwork"
import { progressSteps, type Progress } from "@/lib/orders/status"
import { t } from "@/lib/texts"
import { rich } from "@/lib/texts/rich"
import { cn } from "@/lib/utils"
import { ProgressTracker } from "./ProgressTracker"

interface Props {
  title: string
  progress: Progress
  items: Bought[]
  tracking: string[]
}

/** The print shop in 3D, at the step the order is at. The other steps can be looked at too, and say what they are */
export function OrderStage({ title, progress, items, tracking }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const wipe = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  // A look at another step ends when the order itself moves on
  const [picked, setPicked] = useState<{ step: number; from: number } | null>(null)
  const step = picked?.from === progress.step ? picked.step : progress.step
  const approved = progress.approved === true || progress.step > 0
  const state = useOrderScene({ holder, wipe, items, step, approved: step === progress.step && approved, paused })

  if (state === "unavailable") {
    return (
      <section className="mx-auto max-w-3xl px-4 pt-8">
        <h1 className="display mb-6 text-6xl lg:text-8xl">{title}</h1>
        <div className="inked bg-white p-5">
          <ProgressTracker progress={progress} />
          <Tracking numbers={tracking} />
        </div>
      </section>
    )
  }

  const steps = progressSteps()
  const elsewhere = step !== progress.step
  return (
    <section aria-label={t("progress.label")} className="relative h-[min(calc(100svh-7rem),165vw)] min-h-112 overflow-clip beside:h-[calc(100svh-7rem)] beside:min-h-80 border-b-[2.5px] border-ink bg-stage lg:max-h-220">
      <div ref={holder} aria-hidden className={cn("absolute inset-0 touch-pan-y transition-opacity duration-500 select-none", step < 2 && "cursor-grab active:cursor-grabbing", state === "waiting" && "opacity-0")} />
      <div ref={wipe} aria-hidden className="pointer-events-none absolute inset-0 z-10 translate-y-[101%] bg-ink" />

      <div className="inked pointer-events-none absolute top-3 right-3 left-3 z-20 bg-white px-4 py-3 beside:top-[max(8svh,1rem)] beside:right-auto beside:left-4 beside:w-[min(33vw,28rem)] lg:beside:left-8 lg:beside:p-6 lg:beside:shadow-[8px_8px_0_var(--ink)]">
        <h1 className="font-semibold">{title}</h1>
        <p role="status" className="display text-[11vw] text-balance beside:mt-1 beside:text-[min(5.4vw,6rem)]">
          {elsewhere ? steps[step] : progress.headline}
        </p>
        {elsewhere && (
          <p className="mt-2 inline-block bg-sun px-2 py-1 font-semibold">
            {step < progress.step ? t("progress.look.done") : t("progress.look.ahead")}
          </p>
        )}
        {!elsewhere && <Tracking numbers={tracking} />}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-20">
        <div className="pointer-events-none flex items-end justify-between gap-3 lg:px-8">
          <p className="bg-white px-3 py-1 text-sm">{t("progress.scene")}{step < 2 && ` ${t("progress.scene.drag")}`}</p>
          <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? t("progress.scene.play") : t("progress.scene.pause")} className="pointer-events-auto grid size-11 shrink-0 place-items-center bg-white hover:bg-sun">
            {paused ? <Play className="size-5" aria-hidden /> : <Pause className="size-5" aria-hidden />}
          </button>
        </div>
        <ol className="grid grid-cols-4 border-t-[2.5px] border-ink bg-white">
          {steps.map((name, i) => (
            <li key={i} className="border-ink not-first:border-l-[2.5px]" aria-current={i === progress.step ? "step" : undefined}>
              <button
                type="button"
                aria-pressed={i === step}
                aria-label={readAloud(name, i - progress.step)}
                onClick={() => setPicked({ step: i, from: progress.step })}
                className={cn(
                  "relative flex h-14 w-full items-center justify-center gap-2 px-1 text-sm leading-tight font-semibold hover:bg-sun lg:text-base",
                  i > progress.step && "text-ink-2",
                  i <= progress.step && "bg-leaf-soft",
                  i === step && "bg-ink text-white hover:bg-ink"
                )}
              >
                {i === progress.step && <span className="size-2.5 shrink-0 rounded-full bg-pink" aria-hidden />}
                {name}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function readAloud(step: string, ahead: number): string {
  if (ahead === 0) return t("progress.read.now", { step })
  return ahead < 0 ? t("progress.read.done", { step }) : t("progress.read.ahead", { step })
}

function Tracking({ numbers }: { numbers: string[] }) {
  if (numbers.length === 0) return null
  return (
    <p className="pointer-events-auto mt-2 text-base">
      {rich("progress.tracking", { numbers: <span className="font-semibold tabular-nums select-text">{numbers.join(", ")}</span> })}
    </p>
  )
}
