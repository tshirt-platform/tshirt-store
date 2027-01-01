import { Markdown } from "@/components/common/Markdown"
import { SiteLink } from "@/components/common/SiteLink"
import { HEADING, headingSize } from "@/lib/site/fit-text"
import type { CustomSection } from "@/lib/site/types"
import { cn } from "@/lib/utils"

/** A part of the home page the shop wrote itself: words, and beside them a picture if there is one */
export function Custom({ section: { id, title, body, image, button }, anchor }: { section: CustomSection; anchor: string }) {
  if (!title && !body && !image && !button) return null
  const beside = image !== null && (body !== "" || button !== null)
  return (
    <section id={anchor} aria-labelledby={title ? `${id}-title` : undefined} className="-mt-[2.5px] border-y-[2.5px] border-ink bg-background px-4 py-16 lg:px-8 lg:py-28">
      {title && <h2 id={`${id}-title`} className={cn("display wrap-anywhere", headingSize(title, HEADING))}>{title}</h2>}
      <div className={cn("grid items-start gap-8 lg:gap-14 [*+&]:mt-8 lg:[*+&]:mt-14", beside && "lg:grid-cols-2")}>
        {(body || button) && (
          <div className="min-w-0">
            {body && <Markdown source={body} top={3} className="max-w-[60ch]" />}
            {button && (
              <SiteLink href={button.href} className="inline-block min-h-14 max-w-full bg-ink px-7 py-3.5 text-lg leading-7 font-semibold text-white shadow-[6px_6px_0_var(--pink)] transition-[translate,box-shadow] duration-100 wrap-anywhere hover:bg-black active:translate-[3px] active:shadow-[3px_3px_0_var(--pink)] [*+&]:mt-8">
                {button.label}
              </SiteLink>
            )}
          </div>
        )}
        {image && (
          // Any shape of picture; the shop uploads it as it wants it shown
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" loading="lazy" className={cn("inked h-auto w-full bg-white object-cover", beside ? "max-h-[70svh]" : "max-h-[80svh]")} />
        )}
      </div>
    </section>
  )
}
