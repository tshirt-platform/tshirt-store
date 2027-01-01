"use client"

import type { GarmentColor } from "@tshirt-platform/shared"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

interface Props {
  colors: GarmentColor[]
  selected: GarmentColor
  /** Null when this colour can be ordered, otherwise why not */
  unavailable: (color: GarmentColor) => string | null
  onPick: (color: GarmentColor) => void
  /** What is being coloured, for screen readers */
  noun: string
  className?: string
}

/** Fabric colours as round swatches, 48 px to touch */
export function ColorChoices({ colors, selected, unavailable, onPick, noun, className }: Props) {
  return (
    <div role="group" aria-label={t("cloth.of", { noun })} className={cn("flex flex-wrap gap-1", className)}>
      {colors.map((c) => {
        const reason = unavailable(c)
        const active = c.name === selected.name
        return (
          <button
            key={c.name}
            type="button"
            aria-label={reason ?? c.name}
            aria-pressed={active}
            // Not `disabled`: the reason has to be reachable by keyboard
            aria-disabled={reason !== null}
            onClick={() => reason === null && onPick(c)}
            className="group relative size-12 p-1.5 aria-disabled:cursor-not-allowed"
          >
            <span
              style={{ backgroundColor: c.hex }}
              className={cn(
                "inked relative block size-full overflow-clip rounded-full transition-shadow duration-200",
                active ? "shadow-[inset_0_0_0_3.5px_#fff,inset_0_0_0_5.5px_var(--ink)]" : "group-hover:shadow-[inset_0_0_0_3px_#fff]"
              )}
            >
              {reason && <span className="absolute inset-x-[-20%] top-1/2 h-[5px] -translate-y-1/2 -rotate-45 border-y border-white bg-ink" />}
            </span>
            <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 z-20 hidden -translate-x-1/2 bg-ink px-2.5 py-1 text-sm font-semibold whitespace-nowrap text-white group-hover:block group-focus-visible:block">
              {reason ?? c.name}
            </span>
          </button>
        )
      })}
    </div>
  )
}
