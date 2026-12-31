"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { mockupsForColor, type PrintConfigMeta } from "@tshirt-platform/shared"
import { fetchMockups } from "@/lib/mockup/api"
import { MockupRenderer } from "@/lib/mockup/renderer"
import type { Mockup } from "@/lib/mockup/types"
import { cropTo, restingCamera } from "@/lib/mockup/view"

interface Props {
  ids: PrintConfigMeta["mockups"]
  artwork: HTMLCanvasElement | null
  hex: string
  href: string
}

const PHOTO_WIDTH = 1000
const CARD = { width: 740, height: 1000 }

/** The visitor's sentence on photos of people, once they scroll near it. Left out where it cannot be drawn */
export function OnPeople({ ids, artwork, hex, href }: Props) {
  const box = useRef<HTMLElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [scene, setScene] = useState<{ renderer: MockupRenderer; photos: Mockup[] } | null>(null)
  const [failed, setFailed] = useState(false)
  const offered = (ids?.front?.length ?? 0) > 0

  useEffect(() => {
    if (!box.current) return
    const seen = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px" })
    seen.observe(box.current)
    return () => seen.disconnect()
    // There is no box to watch until the shirt has arrived
  }, [offered])

  useEffect(() => {
    if (!near) return
    let live = true
    let renderer: MockupRenderer | null = null
    void fetchMockups({ front: ids?.front ?? [], back: [] }).then(({ front }) => {
      if (!live) return
      renderer = front.length > 0 ? MockupRenderer.create(PHOTO_WIDTH, () => live && setFailed(true)) : null
      if (renderer) setScene({ renderer, photos: front })
      else setFailed(true)
    })
    return () => {
      live = false
      renderer?.dispose()
    }
  }, [near, ids])

  const shown = scene ? mockupsForColor(scene.photos, hex).slice(0, 3) : []
  const keys = shown.map((m) => m.id).join()

  useEffect(() => {
    if (!scene || !artwork) return
    let live = true
    const { renderer } = scene
    renderer.setArtwork("front", artwork)
    renderer.keep(shown.map((m) => m.id))
    shown.forEach((mockup, i) => {
      const paint = () => {
        const canvas = row.current?.children[i]
        if (!live || !(canvas instanceof HTMLCanvasElement)) return
        renderer.draw(canvas, { mockup, side: "front", hex, view: cropTo(mockup, CARD.width, CARD.height, restingCamera(mockup)), ...CARD })
      }
      renderer.load(mockup).then(paint, () => {})
    })
    return () => {
      live = false
    }
    // `shown` is new on every render; its ids say when it really changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, artwork, hex, keys])

  if (!offered || failed) return null
  return (
    <section ref={box} aria-labelledby="on-people" className="bg-ink pt-20 text-white lg:pt-32">
      <h2 id="on-people" className="display px-4 text-6xl lg:px-8 lg:text-[9rem]">Mặc lên trông thế này</h2>
      <div ref={row} className="mt-10 flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] lg:mt-16 lg:justify-center">
        {(shown.length > 0 ? shown : [null, null]).map((m, i) => (
          <canvas
            key={m?.id ?? i}
            role="img"
            aria-label={m ? `${m.name} mặc áo mang câu của bạn` : "Đang tải ảnh"}
            width={CARD.width}
            height={CARD.height}
            className="h-auto w-[84vw] shrink-0 snap-center bg-ink-2 lg:w-auto lg:min-w-0 lg:flex-1"
          />
        ))}
      </div>
      <div className="flex flex-col gap-6 px-4 pb-16 pt-5 lg:flex-row-reverse lg:items-center lg:justify-between lg:px-8">
        <Link href={href} className="h-14 self-start bg-pink px-7 leading-14 font-semibold text-ink shadow-[6px_6px_0_var(--sun)] transition-[translate,box-shadow] duration-100 active:translate-[3px] active:shadow-[3px_3px_0_var(--sun)]">
          Thêm hình, đổi phông, soi gần
        </Link>
        <p className="text-[15px] text-line">Ảnh minh họa. Hình in được ghép lên ảnh, chưa phải áo thật.</p>
      </div>
    </section>
  )
}
