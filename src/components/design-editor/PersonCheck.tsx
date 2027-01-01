"use client"

import { useEffect } from "react"
import { askToTick } from "@/hooks/ai-notice"
import { setPersonCheckPlace } from "@/lib/ai-pictures/person"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

/** Cloudflare's box. It lives outside the panel, so closing or changing the panel does not end a check that is running */
export default function PersonCheck() {
  const needed = useAiPictures((s) => s.offer?.botCheck)
  const ticking = useAiPictures((s) => s.ticking)
  const hidden = useEditorUi((s) => s.editor?.hidden)
  // Behind the preview nobody sees the box
  useEffect(() => {
    if (ticking && hidden) return askToTick()
  }, [ticking, hidden])
  if (!needed) return null
  return (
    <div
      className={cn(
        "absolute left-1/2 top-16 z-30 w-max max-w-[calc(100%-1rem)] -translate-x-1/2 lg:top-20",
        // Never over the close button of the panel, which ends at 25rem
        "lg:left-[max(50%,35.25rem)]",
        ticking && "inked grid justify-items-center gap-2 bg-white px-1 py-2"
      )}
    >
      {ticking && <p role="status" className="text-sm font-semibold">{t("ai.tick")}</p>}
      <div ref={setPersonCheckPlace} />
    </div>
  )
}
