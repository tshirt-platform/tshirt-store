import { HEADING, headingSize } from "@/lib/site/fit-text"
import type { ProcessSection } from "@/lib/site/types"
import { cn } from "@/lib/utils"

/** The same steps in writing, for visitors who want less motion or whose browser has no WebGL */
export function ProcessList({ section: { title, note, steps } }: { section: ProcessSection }) {
  return (
    <div className="px-4 py-20 lg:px-8 lg:py-32">
      <h2 className={cn("display wrap-anywhere", headingSize(title, HEADING))}>{title}</h2>
      {note && <p className="mt-4 max-w-[60ch] text-lg font-semibold whitespace-pre-line wrap-anywhere">{note}</p>}
      <ol className="mt-10 lg:mt-16">
        {steps.map(({ title, text }, i) => (
          <li key={i} className="grid gap-x-8 gap-y-2 border-t-[2.5px] border-ink py-6 lg:grid-cols-[1fr_1fr] lg:items-baseline">
            <h3 className={cn("display min-w-0 wrap-anywhere", headingSize(title, ["text-5xl lg:text-7xl", "text-4xl lg:text-5xl", "text-3xl lg:text-4xl"]))}>{title}</h3>
            <p className="max-w-[34em] min-w-0 text-lg whitespace-pre-line wrap-anywhere">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
