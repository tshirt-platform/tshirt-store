"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { DEFAULT_GARMENT_COLORS, type GarmentColor } from "@tshirt-platform/shared"
import { ColorChoices } from "@/components/preview/ColorChoices"
import { useWordsArtwork } from "@/hooks/useWordsArtwork"
import { MAX_WORDS_LENGTH } from "@/lib/design/words"
import type { CatalogItem } from "@/lib/product/catalog"
import { useHomeShirt } from "@/lib/store/home-shirt.store"
import { HeroShirt } from "./HeroShirt"
import { OnPeople } from "./OnPeople"

const FIRST_WORDS = "Sài Gòn không ngủ"
const SHOWN_COLORS = 7

/** Type a sentence, see it on a shirt and then on people, and carry on with it in the editor */
export function TryWords({ shirt }: { shirt: CatalogItem | null }) {
  const colors = (shirt?.colors.length ? shirt.colors : DEFAULT_GARMENT_COLORS).slice(0, SHOWN_COLORS)
  const [color, setColor] = useState<GarmentColor>(() => colors.find((c) => c.name === "Trắng") ?? colors[0])
  const [typed, setTyped] = useState(FIRST_WORDS)
  const [printed, setPrinted] = useState(FIRST_WORDS)
  const artwork = useWordsArtwork(printed, color, shirt?.garment)
  useEffect(() => {
    if (artwork) useHomeShirt.getState().wear(color, artwork)
  }, [artwork, color])
  const query = new URLSearchParams({ color: color.name, text: printed })
  const href = shirt ? `/design/${shirt.id}?${query}` : "/products"

  return (
    <>
      <section className="relative overflow-clip border-b-[2.5px] border-ink bg-pink lg:h-[calc(100svh-4rem)] lg:min-h-160 lg:max-h-[1000px]">
        <h1 className="poster relative z-0 px-4 pt-2 text-[27vw] lg:absolute lg:left-0 lg:top-0 lg:px-8 lg:pt-3 lg:text-[min(21vw,calc((min(100svh,1064px)-22.5rem)/2.28))]">
          Nói
          <br />
          bằng áo
        </h1>
        <HeroShirt artwork={artwork} hex={color.hex} className="relative z-10 -mt-[7vw] h-[100vw] max-h-[52svh] lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:h-full lg:max-h-none lg:w-[58%]" />
        <form
          className="relative z-20 px-4 pb-10 lg:absolute lg:bottom-8 lg:left-8 lg:w-[30rem] lg:p-0"
          onSubmit={(e) => {
            e.preventDefault()
            if (typed.trim()) setPrinted(typed.trim())
          }}
        >
          <label htmlFor="words" className="mb-2 block font-semibold">Bạn muốn áo nói gì?</label>
          <div className="inked flex bg-white shadow-[6px_6px_0_var(--ink)]">
            <input
              id="words"
              value={typed}
              maxLength={MAX_WORDS_LENGTH}
              autoComplete="off"
              onChange={(e) => setTyped(e.target.value)}
              className="h-14 min-w-0 flex-1 bg-transparent px-4 text-lg font-semibold outline-offset-[-5px]"
            />
            <button type="submit" className="bg-ink px-6 text-lg font-semibold whitespace-nowrap text-white hover:bg-black">In thử</button>
          </div>
          <ColorChoices colors={colors} selected={color} unavailable={() => null} onPick={setColor} className="-ml-1.5 mt-4 flex-nowrap gap-0 max-lg:justify-between" />
          <Link href={href} className="mt-2 inline-flex h-11 items-center gap-2 font-semibold underline decoration-2 underline-offset-4">
            Sửa tiếp chiếc này <ArrowRight className="size-5" aria-hidden />
          </Link>
        </form>
      </section>
      <OnPeople ids={shirt?.mockups} artwork={artwork} hex={color.hex} href={href} />
    </>
  )
}
