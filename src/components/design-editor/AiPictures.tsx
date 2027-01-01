"use client"

import type { GarmentColor } from "@tshirt-platform/shared"
import { Textarea } from "@/components/ui/textarea"
import { useAddToDesign } from "@/hooks/useAddToDesign"
import { useAiDrawing } from "@/hooks/useAiDrawing"
import { lazyTexts, t } from "@/lib/texts"
import { rich } from "@/lib/texts/rich"
import { AiResult } from "./AiResult"

const MAX_PROMPT = 300
const EXAMPLES = lazyTexts({ first: "ai.example.1", second: "ai.example.2", third: "ai.example.3" })

/** Describe a picture, get a few, put one on the shirt */
export default function AiPictures({ fabric }: { fabric: GarmentColor }) {
  const { offer, prompt, phase, ticking, asked, drawnFrom, pictures, message, lost, start, look, write } = useAiDrawing()
  const { addDrawn, addWords } = useAddToDesign()
  const drawing = phase === "drawing"

  return (
    <div className="grid gap-3">
      <AiResult
        phase={phase}
        ticking={ticking}
        pictures={pictures}
        count={offer?.perRequest ?? 1}
        asked={asked}
        about={drawnFrom}
        message={message}
        fabric={fabric}
        onPick={(p) => void addDrawn(p.blob, drawnFrom)}
        onLook={lost ? look : null}
      />
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          start()
        }}
      >
        <label htmlFor="ai-prompt" className="text-sm font-semibold">
          {t("ai.label")}
        </label>
        <Textarea
          id="ai-prompt"
          rows={2}
          maxLength={MAX_PROMPT}
          value={prompt}
          placeholder={t("ai.placeholder")}
          onChange={(e) => write(e.target.value)}
          className="max-h-32 resize-none"
        />
        {phase !== "drawing" && pictures.length === 0 && !prompt && (
          <div className="flex gap-1.5 max-lg:-mx-3 max-lg:overflow-x-auto max-lg:px-3 lg:grid">
            {Object.entries(EXAMPLES).map(([name, text]) => (
              <button key={name} type="button" onClick={() => write(text)} className="min-h-11 bg-muted max-lg:shrink-0 max-w-full px-3 py-2 text-left text-sm wrap-anywhere max-lg:max-w-[80vw] hover:bg-sun">
                {text}
              </button>
            ))}
          </div>
        )}
        <button
          type="submit"
          disabled={drawing || prompt.trim().length < 3}
          className="inked h-12 bg-ink px-5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {ticking ? t("ai.checking") : drawing ? t("ai.drawing") : pictures.length > 0 ? t("ai.drawAgain") : t("ai.draw")}
        </button>
      </form>
      <p className="text-[13px] text-ink-2">
        {rich("ai.spelling", {
          link: (
            <button type="button" onClick={() => void addWords()} className="text-left font-semibold text-ink underline underline-offset-2">
              {t("ai.spelling.link", { tool: t("tool.text") })}
            </button>
          ),
        })}
      </p>
      <p className="text-[13px] text-ink-2">{t("ai.privacy")}</p>
    </div>
  )
}
