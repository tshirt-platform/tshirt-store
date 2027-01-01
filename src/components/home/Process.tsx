"use client"

import { useRef, type CSSProperties } from "react"
import { useWorkshop } from "@/hooks/useWorkshop"
import { CAPTION, posterLines } from "@/lib/site/fit-text"
import type { ProcessSection } from "@/lib/site/types"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { ProcessList } from "./ProcessList"

/** A long explanation is set smaller, so that it stays beside the machine and not over it */
const textSize = (text: string) => (text.length > 220 ? "text-sm lg:text-base" : text.length > 130 ? "text-[15px] lg:text-lg" : "lg:text-xl")

/** One step beside the scene: its name as large as its longest word allows, and what happens in it */
function Caption({ title, text, shown }: { title: string; text: string; shown: boolean }) {
  const { lines, letters } = posterLines(title, CAPTION)
  return (
    <li className={cn("min-w-0 self-end transition-opacity duration-200 [grid-area:1/1] beside:self-start", shown ? "opacity-100 delay-100" : "opacity-0")}>
      <h3
        style={{ "--letters": letters, "--lines": lines.length } as CSSProperties}
        className={cn(
          "display text-[min(19vw,calc(190vw/var(--letters)),calc(24svh/var(--lines)))] transition-[translate] duration-500 ease-out",
          "beside:text-[min(9.4vw,10.5rem,calc(84vw/var(--letters)),calc(38svh/var(--lines)))]",
          !shown && "translate-y-1/4"
        )}
      >
        {lines.map((line, i) => <span key={i} className="block">{line} </span>)}
      </h3>
      <p className={cn("mt-1 line-clamp-8 max-w-[26em] text-pretty wrap-anywhere beside:mt-3", textSize(text))}>{text}</p>
    </li>
  )
}

/** How a shirt is printed: an ink drop carries the visitor's own shirt through six steps */
export function Process({ section, anchor }: { section: ProcessSection; anchor: string }) {
  const { title, note, steps } = section
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const holder = useRef<HTMLDivElement>(null)
  const wipe = useRef<HTMLDivElement>(null)
  const { state, step, caption, passing, goTo } = useWorkshop({ track, stage, holder, wipe })
  const written = state === "unavailable"

  return (
    <section id={anchor} ref={track} aria-label={title} className={cn("relative -mt-[2.5px] border-y-[2.5px] border-ink bg-leaf", !written && "motion-safe:h-[620svh] motion-safe:lg:h-[760svh]")}>
      <div className={cn(!written && "motion-safe:hidden")}>
        <ProcessList section={section} />
      </div>
      {!written && (
        <div ref={stage} className="sticky top-16 h-[calc(100svh-4rem)] min-h-80 overflow-clip bg-leaf motion-reduce:hidden">
          <div ref={holder} aria-hidden className={cn("absolute inset-0 transition-opacity duration-500", state === "waiting" && "opacity-0")} />
          <div ref={wipe} aria-hidden className="pointer-events-none absolute inset-0 z-10 translate-y-[101%] bg-ink" />
          <div className="absolute top-5 right-4 left-4 z-20 beside:right-auto beside:left-6 beside:max-w-[38vw] lg:top-8 lg:beside:left-8">
            <h2 className="line-clamp-2 font-semibold wrap-anywhere">{title}</h2>
            {note && <p className="line-clamp-2 text-[15px] wrap-anywhere">{note}</p>}
          </div>
          <ol className={cn("pointer-events-none absolute right-4 bottom-20 left-4 z-20 grid transition-opacity duration-200 beside:top-[max(17svh,6rem)] beside:right-auto beside:bottom-auto beside:left-6 lg:beside:left-8 beside:w-[min(38vw,35rem)]", passing && "beside:opacity-0")}>
            {steps.map((s, i) => <Caption key={i} {...s} shown={i === caption} />)}
          </ol>
          <nav aria-label={t("home.process.steps")} className="absolute inset-x-2 bottom-4 z-20 flex beside:inset-x-auto beside:bottom-2 beside:left-3 lg:beside:bottom-6 lg:beside:left-6">
            {steps.map(({ title: name }, i) => (
              <button
                key={i}
                type="button"
                aria-label={t("home.process.step", { number: i + 1, name })}
                aria-current={i === step ? "step" : undefined}
                onClick={() => goTo(i)}
                className="group grid h-12 min-w-12 flex-1 place-items-center font-semibold beside:flex-none"
              >
                <span className="px-2.5 py-1 group-hover:underline group-aria-[current=step]:bg-ink group-aria-[current=step]:text-white">{i + 1}</span>
              </button>
            ))}
          </nav>
        </div>
      )}
    </section>
  )
}
