import { HEADING, headingSize } from "@/lib/site/fit-text"
import type { QuestionsSection } from "@/lib/site/types"
import { cn } from "@/lib/utils"

export function Questions({ section: { title, items }, anchor }: { section: QuestionsSection; anchor: string }) {
  if (items.length === 0) return null
  return (
    <section id={anchor} aria-labelledby="questions" className="grid gap-10 px-4 py-20 lg:grid-cols-2 lg:px-8 lg:py-32">
      <h2 id="questions" className={cn("display wrap-anywhere", headingSize(title, ["text-6xl lg:text-8xl", "text-5xl lg:text-7xl", HEADING[2]]))}>{title}</h2>
      <dl>
        {items.map(({ question, answer }, i) => (
          <div key={i} className="mb-9">
            <dt className="text-xl font-semibold text-pretty wrap-anywhere">{question}</dt>
            <dd className="mt-2 max-w-[52ch] text-[17px] leading-relaxed whitespace-pre-line wrap-anywhere">{answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
