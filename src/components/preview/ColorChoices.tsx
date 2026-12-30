"use client"

import type { GarmentColor } from "@tshirt-platform/shared"
import { cn } from "@/lib/utils"

interface Props {
  colors: GarmentColor[]
  selected: GarmentColor
  /** Null when this colour can be ordered, otherwise why not */
  unavailable: (color: GarmentColor) => string | null
  onPick: (color: GarmentColor) => void
  className?: string
}

/** Fabric colours as round swatches, 48 px to touch */
export function ColorChoices({ colors, selected, unavailable, onPick, className }: Props) {
  return (
    <div role="group" aria-label="Màu áo" className={cn("flex flex-wrap gap-1", className)}>
      {colors.map((c) => {
        const reason = unavailable(c)
        const active = c.name === selected.name
        return (
          <button
            key={c.name}
            type="button"
            title={reason ?? c.name}
            aria-label={reason ?? c.name}
            aria-pressed={active}
            disabled={reason !== null}
            onClick={() => onPick(c)}
            className="group size-12 p-1.5 disabled:cursor-not-allowed disabled:opacity-25"
          >
            <span
              style={{ backgroundColor: c.hex }}
              className={cn(
                "inked block size-full rounded-full transition-shadow duration-200",
                active ? "shadow-[inset_0_0_0_3.5px_#fff,inset_0_0_0_5.5px_var(--ink)]" : "group-hover:shadow-[inset_0_0_0_3px_#fff]"
              )}
            />
          </button>
        )
      })}
    </div>
  )
}
