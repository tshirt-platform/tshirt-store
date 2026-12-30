import * as React from "react"
import { cn } from "@/lib/utils"

/** A native select: typeahead and the phone's own picker matter more than styling for a list of hundreds of wards */
export function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-12 w-full min-w-0 border-[2.5px] border-input bg-white px-3.5 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}
