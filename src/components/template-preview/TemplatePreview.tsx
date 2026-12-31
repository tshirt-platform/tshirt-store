"use client"

import { useEffect, useRef, useState } from "react"
import type { TemplateLine } from "@/lib/canvas/templates"
import { drawTemplate } from "@/lib/canvas/template-picture"
import { askSchema, type PreviewAnswer, type PreviewAsk } from "@/lib/templates/preview-messages"

type Draw = Extract<PreviewAsk, { type: "template-preview:draw" }> & { from: string }

async function toPng(lines: TemplateLine[], cloth: Draw["cloths"][number], size: number): Promise<Blob | null> {
  const canvas = document.createElement("canvas")
  await drawTemplate(canvas, lines, cloth, { size })
  return new Promise((done) => canvas.toBlob(done, "image/png"))
}

/** Draws what the admin page sends, with the code that draws templates everywhere else. Obeys only its own parent window */
export function TemplatePreview({ origins }: { origins: string[] }) {
  const [asked, setAsked] = useState<Draw | null>(null)
  const canvases = useRef<(HTMLCanvasElement | null)[]>([])

  useEffect(() => {
    const listen = (e: MessageEvent<unknown>) => {
      if (window.parent === window || e.source !== window.parent || !origins.includes(e.origin)) return
      const ask = askSchema.safeParse(e.data)
      if (!ask.success) return
      const answer = (a: PreviewAnswer) => window.parent.postMessage(a, e.origin)
      if (ask.data.type === "template-preview:hello") return answer({ type: "template-preview:ready" })
      if (ask.data.type === "template-preview:draw") return setAsked({ ...ask.data, from: e.origin })
      const { id, lines, cloth, size } = ask.data
      toPng(lines, cloth, size)
        .catch(() => null)
        .then((png) => answer({ type: "template-preview:picture", id, png }))
    }
    window.addEventListener("message", listen)
    return () => window.removeEventListener("message", listen)
  }, [origins])

  useEffect(() => {
    if (!asked) return
    let left = false
    void (async () => {
      let heights: number[] | null = null
      for (const [i, cloth] of asked.cloths.entries()) {
        const canvas = canvases.current[i]
        if (canvas) heights = await drawTemplate(canvas, asked.lines, cloth, { stale: () => left })
        if (left) return
      }
      if (!heights) return
      const said: PreviewAnswer = { type: "template-preview:drawn", id: asked.id, heights }
      window.parent.postMessage(said, asked.from)
    })().catch(() => {}) // the next change draws it again
    return () => {
      left = true
    }
  }, [asked])

  return (
    <div className="flex h-dvh">
      {asked?.cloths.map((cloth, i) => (
        <div key={i} className="@container grid min-w-0 flex-1 place-content-center overflow-hidden *:w-[min(100cqw,100dvh)]" style={{ backgroundColor: cloth.hex }}>
          <canvas ref={(c) => void (canvases.current[i] = c)} width={800} height={800} aria-hidden className="aspect-square" />
        </div>
      ))}
    </div>
  )
}
