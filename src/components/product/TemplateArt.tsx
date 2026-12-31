"use client"

import { useEffect, useRef } from "react"
import type { GarmentColor } from "@tshirt-platform/shared"
import { drawTemplate } from "@/lib/canvas/template-picture"
import type { DesignTemplate } from "@/lib/canvas/templates"

/** A template as it will be printed on this cloth. Its parent is a container as wide as the print area */
export function TemplateArt({ template, fabric }: { template: DesignTemplate; fabric: GarmentColor }) {
  const box = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = box.current
    if (!canvas || template.kind !== "text") return
    let left = false
    // Its fonts are only fetched once it is about to be seen
    const watch = new IntersectionObserver(
      (seen) => {
        if (!seen.some((e) => e.isIntersecting)) return
        watch.disconnect()
        drawTemplate(canvas, template.lines, fabric, { stale: () => left }).catch(() => {}) // the card has its name without it
      },
      { rootMargin: "400px" }
    )
    watch.observe(canvas)
    return () => {
      left = true
      watch.disconnect()
    }
  }, [template, fabric])

  if (template.kind === "picture") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={template.thumb} alt="" loading="lazy" className="mx-auto aspect-square w-[72%] object-contain" />
    )
  }
  return <canvas ref={box} width={800} height={800} aria-hidden className="aspect-square w-full" />
}
