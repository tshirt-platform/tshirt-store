import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** One part of a product's page: its name on the left, what there is to know on the right */
export function Section({ id, title, className, children }: { id: string; title: string; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn("border-t-[2.5px] border-ink px-4 py-12 lg:grid lg:grid-cols-[1fr_1.7fr] lg:gap-12 lg:border-t-0 lg:border-b-[2.5px] lg:px-8 lg:py-20", className)}>
      <h2 id={id} className="display scroll-mt-24 text-5xl max-lg:mb-6 lg:text-7xl">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  )
}
