"use client"

import { useRef } from "react"
import { useWorkshop } from "@/hooks/useWorkshop"
import { cn } from "@/lib/utils"
import { ProcessList, STEPS } from "./ProcessList"

/** How a shirt will be printed: an ink drop carries the visitor's own shirt through six steps. A plan, and said to be one */
export function Process() {
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const holder = useRef<HTMLDivElement>(null)
  const wipe = useRef<HTMLDivElement>(null)
  const { state, step, caption, passing, goTo } = useWorkshop({ track, stage, holder, wipe })
  const written = state === "unavailable"

  return (
    <section id="cach-in" ref={track} aria-label="Áo được in thế nào" className={cn("relative border-y-[2.5px] border-ink bg-leaf", !written && "motion-safe:h-[620svh] motion-safe:lg:h-[760svh]")}>
      <div className={cn(!written && "motion-safe:hidden")}>
        <ProcessList />
      </div>
      {!written && (
        <div ref={stage} className="sticky top-16 h-[calc(100svh-4rem)] min-h-80 overflow-clip bg-leaf motion-reduce:hidden">
          <div ref={holder} aria-hidden className={cn("absolute inset-0 transition-opacity duration-500", state === "waiting" && "opacity-0")} />
          <div ref={wipe} aria-hidden className="pointer-events-none absolute inset-0 z-10 translate-y-[101%] bg-ink" />
          <div className="absolute top-5 left-4 z-20 beside:left-6 lg:top-8 lg:beside:left-8">
            <h2 className="font-semibold">Áo được in thế nào</h2>
            <p className="text-[15px]">Quy trình dự kiến, áp dụng khi mở bán.</p>
          </div>
          <ol className={cn("pointer-events-none absolute right-4 bottom-20 left-4 z-20 grid transition-opacity duration-200 beside:top-[max(17svh,6rem)] beside:right-auto beside:bottom-auto beside:left-6 lg:beside:left-8 beside:w-[min(38vw,35rem)]", passing && "beside:opacity-0")}>
            {STEPS.map(([name, text], i) => (
              <li key={name} className={cn("[grid-area:1/1] self-end transition-opacity duration-200 beside:self-start", i === caption ? "opacity-100 delay-100" : "opacity-0")}>
                <h3 className={cn("display text-[19vw] transition-[translate] duration-500 ease-out beside:text-[min(9.4vw,10.5rem)]", i !== caption && "translate-y-1/4")}>{name}</h3>
                <p className="mt-1 max-w-[26em] text-pretty beside:mt-3 lg:text-xl">{text}</p>
              </li>
            ))}
          </ol>
          <nav aria-label="Các bước" className="absolute inset-x-2 bottom-4 z-20 flex beside:inset-x-auto beside:bottom-2 beside:left-3 lg:beside:bottom-6 lg:beside:left-6">
            {STEPS.map(([name], i) => (
              <button
                key={name}
                type="button"
                aria-label={`Bước ${i + 1}: ${name}`}
                aria-current={i === step ? "step" : undefined}
                onClick={() => goTo(i)}
                className="group grid h-12 min-w-12 place-items-center font-semibold flex-1 beside:flex-none"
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
