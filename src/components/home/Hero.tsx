"use client"

import { useState, type CSSProperties } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { ColorChoices } from "@/components/preview/ColorChoices"
import { MAX_WORDS_LENGTH } from "@/lib/design/words"
import { nounOf } from "@/lib/print/garment-words"
import { posterLines } from "@/lib/site/fit-text"
import type { HeroSection } from "@/lib/site/types"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { HeroShirt } from "./HeroShirt"
import { useTryOn } from "./TryOn"

/** Swatches that fit side by side on a phone */
const ONE_ROW = 7

/** Type a sentence and see it on a shirt. The shop's own poster stands behind it, as large as its words allow */
export function Hero({ section, anchor }: { section: HeroSection; anchor: string }) {
  const { title, label, example, button } = section
  const { colors, color, artwork, href, pick, print } = useTryOn()
  const [typed, setTyped] = useState(example.slice(0, MAX_WORDS_LENGTH))
  const { lines, letters } = posterLines(title)
  // On a wide screen the lines and the form below them share the height. A few large letters may reach behind the
  // shirt and still be read, a sentence may not
  const size = { "--letters": letters, "--lines": lines.length, "--room": letters > 9 ? "122vw" : "147vw" } as CSSProperties

  return (
    <section id={anchor} className="relative overflow-clip border-b-[2.5px] border-ink bg-pink lg:h-[calc(100svh-4rem)] lg:min-h-160 lg:max-h-[1000px]">
      <h1
        style={size}
        className="poster relative z-0 px-4 pt-2 text-[min(27vw,calc(189vw/var(--letters)))] lg:absolute lg:left-0 lg:top-0 lg:px-8 lg:pt-3 lg:text-[min(21vw,calc(var(--room)/var(--letters)),calc((min(100svh,1064px)-22.5rem)/(1.14*var(--lines))))]"
      >
        {lines.map((line, i) => <span key={i} className="block">{line} </span>)}
      </h1>
      <HeroShirt artwork={artwork} hex={color.hex} className="relative z-10 -mt-[7vw] h-[100vw] max-h-[52svh] lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:h-full lg:max-h-none lg:w-[58%]" />
      <form
        className="relative z-20 px-4 pb-10 lg:absolute lg:bottom-8 lg:left-8 lg:w-[30rem] lg:p-0"
        onSubmit={(e) => {
          e.preventDefault()
          if (typed.trim()) print(typed.trim())
        }}
      >
        <label htmlFor="words" className="mb-2 line-clamp-3 font-semibold text-pretty wrap-anywhere">{label}</label>
        <div className="inked flex bg-white shadow-[6px_6px_0_var(--ink)]">
          <input
            id="words"
            value={typed}
            maxLength={MAX_WORDS_LENGTH}
            autoComplete="off"
            onChange={(e) => setTyped(e.target.value)}
            className="h-14 min-w-0 flex-1 bg-transparent px-4 text-lg font-semibold outline-offset-[-5px]"
          />
          <button type="submit" className="max-w-1/2 truncate bg-ink px-6 text-lg font-semibold whitespace-nowrap text-white hover:bg-black">{button}</button>
        </div>
        <ColorChoices noun={nounOf("tshirt")} colors={colors} selected={color} unavailable={() => null} onPick={pick} className={cn("-ml-1.5 mt-4 gap-0", colors.length <= ONE_ROW && "flex-nowrap max-lg:justify-between")} />
        <Link href={href} className="mt-2 inline-flex h-11 items-center gap-2 font-semibold underline decoration-2 underline-offset-4">
          {t("home.hero.continue")} <ArrowRight className="size-5" aria-hidden />
        </Link>
      </form>
    </section>
  )
}
