"use client"

import type { GarmentColor } from "@tshirt-platform/shared"
import { Textarea } from "@/components/ui/textarea"
import { useAddToDesign } from "@/hooks/useAddToDesign"
import { useAiDrawing } from "@/hooks/useAiDrawing"
import { setPersonCheckPlace } from "@/lib/ai-pictures/person"
import { AiResult } from "./AiResult"

const MAX_PROMPT = 300
const EXAMPLES = ["Mèo phi hành gia ngồi trên trăng", "Ly cà phê sữa đá, tranh cổ động", "Phố cổ Hội An, nét mực đen"]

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
          Tả hình bạn muốn
        </label>
        <Textarea
          id="ai-prompt"
          rows={2}
          maxLength={MAX_PROMPT}
          value={prompt}
          placeholder="Con gì, đang làm gì, vẽ kiểu nào"
          onChange={(e) => write(e.target.value)}
          className="max-h-32 resize-none"
        />
        {phase !== "drawing" && pictures.length === 0 && !prompt && (
          <div className="flex gap-1.5 max-lg:-mx-3 max-lg:overflow-x-auto max-lg:px-3 lg:grid">
            {EXAMPLES.map((text) => (
              <button key={text} type="button" onClick={() => write(text)} className="min-h-11 bg-muted max-lg:shrink-0 px-3 py-2 text-left text-sm hover:bg-sun">
                {text}
              </button>
            ))}
          </div>
        )}
        {offer?.botCheck && <div ref={setPersonCheckPlace} />}
        <button
          type="submit"
          disabled={drawing || prompt.trim().length < 3}
          className="inked h-12 bg-ink px-5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {ticking ? "Chờ xác nhận…" : drawing ? "Đang vẽ…" : pictures.length > 0 ? "Vẽ ảnh khác" : "Vẽ ảnh"}
        </button>
      </form>
      <p className="text-[13px] text-ink-2">
        AI hay viết sai chữ tiếng Việt. Muốn có chữ thì{" "}
        <button type="button" onClick={() => void addWords()} className="font-semibold text-ink underline underline-offset-2">
          thêm bằng công cụ Chữ
        </button>
        , chữ sẽ đúng dấu và sửa được.
      </p>
      <p className="text-[13px] text-ink-2">Lời tả được gửi cho dịch vụ AI bên ngoài, nên đừng ghi thông tin cá nhân.</p>
    </div>
  )
}
