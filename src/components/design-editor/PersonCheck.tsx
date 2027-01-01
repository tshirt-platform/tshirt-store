"use client"

import { setPersonCheckPlace } from "@/lib/ai-pictures/person"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { cn } from "@/lib/utils"

/** Cloudflare's box. It lives outside the panel, so closing or changing the panel does not end a check that is running */
export default function PersonCheck() {
  const needed = useAiPictures((s) => s.offer?.botCheck)
  const ticking = useAiPictures((s) => s.ticking)
  if (!needed) return null
  return (
    <div
      className={cn(
        "absolute left-1/2 top-16 z-30 w-max max-w-[calc(100%-1rem)] -translate-x-1/2 lg:top-20",
        ticking && "inked grid justify-items-center gap-2 bg-white p-2"
      )}
    >
      {ticking && <p role="status" className="text-sm font-semibold">Tick vào ô này để bắt đầu vẽ</p>}
      <div ref={setPersonCheckPlace} />
    </div>
  )
}
