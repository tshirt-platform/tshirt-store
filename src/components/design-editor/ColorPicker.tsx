"use client"

import { useDesignStore } from "@/lib/store/design.store"
import { isColorAvailable } from "@/lib/print/garment"
import { cn } from "@/lib/utils"

export default function ColorPicker() {
  const garment = useDesignStore((s) => s.garment)
  const setColor = useDesignStore((s) => s.setColor)

  if (!garment) return null

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-studio-charcoal/60">
        Màu áo: <span className="font-medium">{garment.color.name}</span>
      </span>
      <div className="flex gap-1">
        {garment.config.colors.map((c) => {
          const available = isColorAvailable(garment, c)
          const label = available ? c.name : `${c.name} (không có size ${garment.size})`
          return (
            <button
              key={c.name}
              type="button"
              title={label}
              aria-label={label}
              disabled={!available}
              onClick={() => setColor(c)}
              style={{ backgroundColor: c.hex }}
              className={cn(
                "size-5 rounded-full border border-black/15 transition-all disabled:cursor-not-allowed disabled:opacity-30",
                garment.color.name === c.name
                  ? "ring-2 ring-studio-charcoal ring-offset-1"
                  : "hover:ring-2 hover:ring-black/20 hover:ring-offset-1"
              )}
            />
          )
        })}
      </div>
    </div>
  )
}
